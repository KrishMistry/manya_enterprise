CREATE TABLE inquiries (
  id uuid PRIMARY KEY,
  reference varchar(48) NOT NULL UNIQUE,
  full_name varchar(80) NOT NULL CHECK (char_length(full_name) BETWEEN 1 AND 80),
  company_name varchar(100) NOT NULL DEFAULT '',
  phone_number varchar(25) NOT NULL,
  email_address varchar(254) NOT NULL,
  service_required varchar(80) NOT NULL,
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 2000),
  plant_capacity varchar(80) NOT NULL DEFAULT '',
  location_city varchar(80) NOT NULL DEFAULT '',
  urgency_level varchar(80) NOT NULL,
  status varchar(16) NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'reviewed', 'contacted')),
  dedupe_key char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX inquiries_created_at_idx ON inquiries (created_at DESC);
CREATE INDEX inquiries_status_created_at_idx ON inquiries (status, created_at DESC);
CREATE INDEX inquiries_dedupe_created_at_idx ON inquiries (dedupe_key, created_at DESC);

CREATE TABLE admin_users (
  id uuid PRIMARY KEY,
  email varchar(254) NOT NULL UNIQUE,
  password_hash varchar(100) NOT NULL,
  role varchar(16) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'viewer')),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz,
  disabled_at timestamptz
);

CREATE TABLE admin_sessions (
  token_hash char(64) PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX admin_sessions_expires_at_idx ON admin_sessions (expires_at);

CREATE TABLE admin_login_limits (
  key_hash char(64) PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  attempt_count integer NOT NULL CHECK (attempt_count > 0)
);

CREATE TABLE admin_audit_events (
  id bigserial PRIMARY KEY,
  actor_id uuid REFERENCES admin_users(id) ON DELETE SET NULL,
  action varchar(48) NOT NULL,
  target_id uuid,
  request_id varchar(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_audit_events_created_at_idx ON admin_audit_events (created_at DESC);
CREATE INDEX admin_audit_events_actor_created_at_idx ON admin_audit_events (actor_id, created_at DESC);
CREATE TABLE inquiry_rate_limits (
  key_hash char(64) PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  attempt_count integer NOT NULL CHECK (attempt_count > 0)
);
CREATE INDEX inquiry_rate_limits_window_started_at_idx ON inquiry_rate_limits (window_started_at);