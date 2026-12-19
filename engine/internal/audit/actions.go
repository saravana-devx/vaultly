package audit

import "slices"

// Actions lists every action the engine records. Search accepts only these, and a test keeps the
// list in step with the code.
var Actions = []string{
	"agent.deny", "agent.done", "agent.issue", "agent.revoke", "agent.use",
	"audit.search",
	"auth.login", "auth.mfa_disabled", "auth.mfa_enabled", "auth.mfa_failed", "auth.mfa_recovery_regenerated",
	"auth.passkey_added", "auth.passkey_removed", "auth.recovery_code_used", "auth.register",
	"change.approve", "change.cancel", "change.reject", "change.request", "change.view",
	"dynamic.create", "dynamic.delete", "dynamic.lease", "dynamic.revoke",
	"environment.create", "environment.delete", "environment.protect", "environment.unprotect",
	"integration.create", "integration.delete", "integration.sync",
	"member.add", "member.env_roles", "member.invite", "member.invite_revoke", "member.join", "member.remove", "member.role_change",
	"org.backup", "org.restore",
	"project.create", "project.delete",
	"secret.compare", "secret.create", "secret.delete", "secret.expired", "secret.export", "secret.fetch",
	"secret.import", "secret.read", "secret.rollback", "secret.rotate", "secret.update",
	"token.create", "token.denied", "token.revoke",
	"webhook.create", "webhook.delete", "webhook.test", "webhook.update",
}

func ValidAction(a string) bool { return slices.Contains(Actions, a) }
