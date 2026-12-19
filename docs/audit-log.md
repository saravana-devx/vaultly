# The audit log

The audit log records who did what, and when: sign-ins, secret reads and changes, token use, membership changes, backups and more. Only admins can see it, under Audit log.

## What an entry shows

Each entry has the time, who did it (a person or a token), what happened, the resource, the project and the IP address. Revealing or exporting a value is recorded too, so you can see who looked at a secret as well as who changed it. The log never contains secret values.

## Finding something

Filter the log by type, such as secrets, service tokens, sign-ins or members. The search box looks through the events loaded so far by person, resource, project or IP address. Choose Load more to search further back.
