# What an environment is

An environment is a separate set of secrets inside a project. A project is one application or service, and it starts with three environments: development, staging and production. Admins can add more.

Each environment usually holds the same keys with different values. For example, `DATABASE_URL` can point to a local database in development and to the live database in production. Changing a value in one environment does not change it in another.

## Folders

Inside an environment, secrets live in folders such as `/stripe` or `/database`. A service token is tied to one environment and one folder, so an app receives only the secrets it needs.

## Who can access an environment

Members have a workspace role: admin, developer or viewer. An admin can override that role for a single environment, for example developer in development and no access to production. Someone with no access to an environment cannot see its secrets, and search never returns them.

## Protected environments

An admin can mark an environment as protected in the project's Settings. When a developer then saves or deletes a secret there, Vaultly opens a change request instead of changing it. Apps keep getting the old value until someone else approves the request. You cannot approve your own change. Admins write directly.

## Comparing environments

The Compare tab lines up environments key by key. It shows which keys are missing somewhere and which have different values, without showing the values themselves.
