-- Lets Vaultly make a database login for each report and delete it afterwards (a dynamic secret).
-- Vaultly's own role can create roles and hand out reports_read, and nothing more.
\getenv vaultly_password REPORTS_VAULTLY_PASSWORD
CREATE ROLE reports_read NOLOGIN;
GRANT SELECT ON orders TO reports_read;

CREATE ROLE vaultly LOGIN CREATEROLE PASSWORD :'vaultly_password';
GRANT reports_read TO vaultly WITH ADMIN OPTION;
-- so that it may also disconnect and clean up after the roles it made
ALTER ROLE vaultly SET createrole_self_grant = 'set, inherit';
