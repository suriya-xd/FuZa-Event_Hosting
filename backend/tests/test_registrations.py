import uuid
from datetime import datetime, timezone
import pytest
from app.schemas.registration import RegistrationCreate, RegistrationResponse, RegistrationStatus

def test_registration_schemas():
    event_id = str(uuid.uuid4())
    reg_in = RegistrationCreate(event_id=event_id)
    assert reg_in.event_id == event_id

    reg_out = RegistrationResponse(
        id=str(uuid.uuid4()),
        event_id=event_id,
        user_id=str(uuid.uuid4()),
        status=RegistrationStatus.CONFIRMED,
        attended=False,
        registered_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    assert reg_out.status == RegistrationStatus.CONFIRMED
    assert reg_out.attended is False
