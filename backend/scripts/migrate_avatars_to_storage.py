"""One-off: move base64 profile pictures into the Supabase Storage `avatars` bucket.

For every profile whose display_picture_url is a data: URL, this
  1. decodes it, center-crops to a 256x256 WebP,
  2. uploads it to avatars/<user_id>/<timestamp>.webp (cached for a year),
  3. points profiles.display_picture_url at the public URL,
and then replaces any data: URL left in auth user_metadata (which Supabase copies
into every session token) with that same URL.

Dry run by default; pass --apply to write. Pillow is only needed for this script:

    cd backend && uv run --with pillow python scripts/migrate_avatars_to_storage.py [--apply]
"""
import argparse
import base64
import io
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from PIL import Image, ImageOps  # noqa: E402

from app.core.supabase import get_supabase_admin  # noqa: E402

BUCKET = "avatars"
SIZE = 256


def to_webp(data_url: str) -> bytes:
    _, encoded = data_url.split(",", 1)
    img = ImageOps.exif_transpose(Image.open(io.BytesIO(base64.b64decode(encoded)))).convert("RGB")
    side = min(img.size)
    left, top = (img.width - side) // 2, (img.height - side) // 2
    img = img.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.LANCZOS)
    out = io.BytesIO()
    img.save(out, "WEBP", quality=82)
    return out.getvalue()


def is_data_url(value) -> bool:
    return isinstance(value, str) and value.startswith("data:")


def main(apply: bool) -> None:
    sb = get_supabase_admin()
    bucket = sb.storage.from_(BUCKET)
    mode = "APPLY" if apply else "DRY RUN"
    print(f"[{mode}]")

    # 1. Profiles
    rows = sb.table("profiles").select("id, display_picture_url").like("display_picture_url", "data:%").execute().data or []
    if apply and rows:
        # Keep the originals so the migration can be undone.
        backup = Path(f"avatar_backup_{int(time.time())}.json")
        backup.write_text(json.dumps(rows))
        print(f"Backed up {len(rows)} original pictures to {backup.resolve()}")
    migrated = {row["id"] for row in rows}
    new_urls = {}
    for row in rows:
        user_id = row["id"]
        before = len(row["display_picture_url"])
        webp = to_webp(row["display_picture_url"])
        path = f"{user_id}/{int(time.time() * 1000)}.webp"
        print(f"profile {user_id}: {before / 1024:.0f} KB base64 -> {len(webp) / 1024:.0f} KB webp")
        if not apply:
            continue
        bucket.upload(path, webp, {"content-type": "image/webp", "cache-control": "31536000", "upsert": "false"})
        url = bucket.get_public_url(path).rstrip("?")
        sb.table("profiles").update({"display_picture_url": url}).eq("id", user_id).execute()
        new_urls[user_id] = url
        print(f"  -> {url}")

    # 2. Auth metadata
    users = sb.auth.admin.list_users(page=1, per_page=1000)
    for user in users:
        meta = user.user_metadata or {}
        if not is_data_url(meta.get("display_picture_url")):
            continue
        user_id = str(user.id)
        replacement = new_urls.get(user_id)
        if replacement is None and not apply and user_id in migrated:
            replacement = "<new storage URL>"
        if replacement is None:
            current = sb.table("profiles").select("display_picture_url").eq("id", user_id).execute().data
            current_url = current[0].get("display_picture_url") if current else None
            replacement = None if is_data_url(current_url) else current_url
        print(f"auth {user_id}: {len(meta['display_picture_url']) / 1024:.0f} KB in metadata -> {replacement or '(removed)'}")
        if apply:
            # GoTrue merges user_metadata keys; a null value deletes the key.
            sb.auth.admin.update_user_by_id(user_id, {"user_metadata": {"display_picture_url": replacement}})

    if not apply:
        print("Nothing written. Re-run with --apply.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--apply", action="store_true", help="write changes (default: dry run)")
    main(parser.parse_args().apply)
