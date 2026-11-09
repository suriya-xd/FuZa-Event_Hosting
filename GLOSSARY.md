# FuZa

FuZa hosts paid and free football events: organizers publish events, players register and pay, and the squads are split into teams on match day.

## Language

### Access

**Caller**:
The signed-in person on whose behalf a request is made, identified by their verified Supabase session.
_Avoid_: current user id, x-user-id

**Role**:
The single level of access a person holds, ranked `user < media manager < organizer < super admin`. Each role can do everything the roles below it can.
_Avoid_: admin (as a role value), Head Organizer

**User**:
A player with no admin access. They can register for events, pay, and manage their own profile.
_Avoid_: member, customer

**Media manager**:
An admin who can manage event media but cannot change events.

**Organizer**:
An admin who creates and runs events: editing, cancelling, inviting players, issuing passes, and seeing analytics.
_Avoid_: host, admin

**Super admin**:
An organizer who can also invite, promote and remove other admins.
_Avoid_: Head Organizer, owner

**Admin invitation**:
A time-limited offer of a Role, sent to an email address. The person who signs in with that email accepts it.
_Avoid_: admin invite link, invite (unqualified, which is ambiguous with a player invite)
