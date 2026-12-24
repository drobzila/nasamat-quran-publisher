-- Enforce tenant membership on writes. Read authorization must still be checked
-- by every API handler; these triggers are a database integrity backstop.
PRAGMA foreign_keys = ON;

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_workspace_owner
  ON workspace_members(workspace_id)
  WHERE role = 'owner';

CREATE TRIGGER IF NOT EXISTS trg_workspace_owner_membership_insert
AFTER INSERT ON workspaces
BEGIN
  INSERT INTO workspace_members (workspace_id, user_id, role)
  VALUES (NEW.id, NEW.owner_user_id, 'owner');
END;

CREATE TRIGGER IF NOT EXISTS trg_workspace_owner_immutable
BEFORE UPDATE OF owner_user_id ON workspaces
WHEN NEW.owner_user_id <> OLD.owner_user_id
BEGIN
  SELECT RAISE(ABORT, 'workspace owner transfer requires an explicit transfer workflow');
END;

CREATE TRIGGER IF NOT EXISTS trg_member_owner_role_insert
BEFORE INSERT ON workspace_members
WHEN NEW.role = 'owner'
 AND NEW.user_id <> (SELECT owner_user_id FROM workspaces WHERE id = NEW.workspace_id)
BEGIN
  SELECT RAISE(ABORT, 'owner role must match workspaces.owner_user_id');
END;

CREATE TRIGGER IF NOT EXISTS trg_member_owner_role_update
BEFORE UPDATE OF workspace_id, user_id, role ON workspace_members
WHEN NEW.role = 'owner'
 AND NEW.user_id <> (SELECT owner_user_id FROM workspaces WHERE id = NEW.workspace_id)
BEGIN
  SELECT RAISE(ABORT, 'owner role must match workspaces.owner_user_id');
END;

CREATE TRIGGER IF NOT EXISTS trg_prevent_owner_membership_delete
BEFORE DELETE ON workspace_members
WHEN OLD.role = 'owner'
BEGIN
  SELECT RAISE(ABORT, 'workspace owner membership cannot be deleted');
END;

CREATE TRIGGER IF NOT EXISTS trg_prevent_owner_role_downgrade
BEFORE UPDATE OF role ON workspace_members
WHEN OLD.role = 'owner' AND NEW.role <> 'owner'
BEGIN
  SELECT RAISE(ABORT, 'workspace owner role cannot be downgraded');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_creator_membership
BEFORE INSERT ON media_assets
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_members
  WHERE workspace_id = NEW.workspace_id AND user_id = NEW.created_by
)
BEGIN
  SELECT RAISE(ABORT, 'media creator must belong to workspace');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_creator_membership_update
BEFORE UPDATE OF workspace_id, created_by ON media_assets
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_members
  WHERE workspace_id = NEW.workspace_id AND user_id = NEW.created_by
)
BEGIN
  SELECT RAISE(ABORT, 'media creator must belong to workspace');
END;

CREATE TRIGGER IF NOT EXISTS trg_generation_requester_membership
BEFORE INSERT ON generation_jobs
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_members
  WHERE workspace_id = NEW.workspace_id AND user_id = NEW.requested_by
)
BEGIN
  SELECT RAISE(ABORT, 'generation requester must belong to workspace');
END;

CREATE TRIGGER IF NOT EXISTS trg_generation_requester_membership_update
BEFORE UPDATE OF workspace_id, requested_by ON generation_jobs
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_members
  WHERE workspace_id = NEW.workspace_id AND user_id = NEW.requested_by
)
BEGIN
  SELECT RAISE(ABORT, 'generation requester must belong to workspace');
END;

CREATE TRIGGER IF NOT EXISTS trg_social_connector_membership
BEFORE INSERT ON social_accounts
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_members
  WHERE workspace_id = NEW.workspace_id AND user_id = NEW.connected_by
)
BEGIN
  SELECT RAISE(ABORT, 'social account connector must belong to workspace');
END;

CREATE TRIGGER IF NOT EXISTS trg_social_connector_membership_update
BEFORE UPDATE OF workspace_id, connected_by ON social_accounts
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_members
  WHERE workspace_id = NEW.workspace_id AND user_id = NEW.connected_by
)
BEGIN
  SELECT RAISE(ABORT, 'social account connector must belong to workspace');
END;

CREATE TRIGGER IF NOT EXISTS trg_publish_requester_membership
BEFORE INSERT ON publish_jobs
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_members
  WHERE workspace_id = NEW.workspace_id AND user_id = NEW.requested_by
)
BEGIN
  SELECT RAISE(ABORT, 'publish requester must belong to workspace');
END;

CREATE TRIGGER IF NOT EXISTS trg_publish_requester_membership_update
BEFORE UPDATE OF workspace_id, requested_by ON publish_jobs
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_members
  WHERE workspace_id = NEW.workspace_id AND user_id = NEW.requested_by
)
BEGIN
  SELECT RAISE(ABORT, 'publish requester must belong to workspace');
END;

CREATE TRIGGER IF NOT EXISTS trg_audit_actor_membership
BEFORE INSERT ON audit_events
WHEN NEW.actor_user_id IS NOT NULL
 AND NOT EXISTS (
  SELECT 1 FROM workspace_members
  WHERE workspace_id = NEW.workspace_id AND user_id = NEW.actor_user_id
)
BEGIN
  SELECT RAISE(ABORT, 'audit actor must belong to workspace');
END;
