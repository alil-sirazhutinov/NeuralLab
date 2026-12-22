-- Only for a NEW local development cluster, via psql -d postgres -f db/local.sql
CREATE DATABASE neurallab_auth_lab;
\connect neurallab_auth_lab
\ir server.sql
CREATE ROLE neurallab_lab_client LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
GRANT USAGE ON SCHEMA neurallab TO neurallab_lab_client;
GRANT SELECT, INSERT ON neurallab.accounts TO neurallab_lab_client;
GRANT SELECT, INSERT, DELETE ON neurallab.sessions TO neurallab_lab_client;
GRANT SELECT, INSERT, UPDATE, DELETE ON neurallab.limits TO neurallab_lab_client;
GRANT SELECT ON neurallab.migrations,neurallab.account_activity TO neurallab_lab_client;
INSERT INTO neurallab.migrations(version) VALUES('r2-v1');
