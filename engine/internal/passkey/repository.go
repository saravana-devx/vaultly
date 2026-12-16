package passkey

import (
	"context"

	"github.com/go-webauthn/webauthn/webauthn"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"vaultly/internal/dberr"
)

type Repository struct{ db *pgxpool.Pool }

func NewRepository(db *pgxpool.Pool) *Repository { return &Repository{db: db} }

const columns = `id,user_id,credential_id,public_key,sign_count,transports,name_enc,flags,aaguid,
	attestation_type,attestation_format,created_at,last_used_at`

func scan(row pgx.Row) (*Record, error) {
	r := &Record{}
	var (
		signCount  int64
		flags      int16
		transports []string
	)
	err := row.Scan(&r.ID, &r.UserID, &r.Cred.ID, &r.Cred.PublicKey, &signCount, &transports, &r.NameEnc, &flags,
		&r.Cred.Authenticator.AAGUID, &r.Cred.AttestationType, &r.Cred.AttestationFormat, &r.CreatedAt, &r.LastUsedAt)
	if err != nil {
		return nil, err
	}
	r.Cred.Authenticator.SignCount = uint32(signCount)
	r.Cred.Transport = toTransports(transports)
	r.Cred.Flags = webauthn.CredentialFlagsFromMsgpByte(byte(flags))
	return r, nil
}

func (r *Repository) List(ctx context.Context, userID uuid.UUID) ([]Record, error) {
	rows, err := r.db.Query(ctx, `SELECT `+columns+` FROM webauthn_credentials WHERE user_id=$1 ORDER BY created_at`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Record{}
	for rows.Next() {
		rec, err := scan(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, *rec)
	}
	return out, rows.Err()
}

func (r *Repository) Count(ctx context.Context, userID uuid.UUID) (int, error) {
	var n int
	err := r.db.QueryRow(ctx, `SELECT count(*) FROM webauthn_credentials WHERE user_id=$1`, userID).Scan(&n)
	return n, err
}

// Factors reports the account's other second factors.
func (r *Repository) Factors(ctx context.Context, userID uuid.UUID) (Factors, error) {
	var f Factors
	err := r.db.QueryRow(ctx, `
		SELECT u.totp_secret_enc IS NOT NULL,
		       (SELECT count(*) FROM mfa_recovery_codes c WHERE c.user_id=u.id AND c.used_at IS NULL)
		FROM users u WHERE u.id=$1`, userID).Scan(&f.TOTP, &f.RecoveryLeft)
	return f, err
}

// Insert stores a new credential. When codeHashes is not nil the account's recovery codes are
// replaced in the same transaction, so a passkey never turns two-factor on without them.
func (r *Repository) Insert(ctx context.Context, userID uuid.UUID, nameEnc string, c *webauthn.Credential, codeHashes [][]byte) (*Record, error) {
	var rec *Record
	err := pgx.BeginFunc(ctx, r.db, func(tx pgx.Tx) error {
		var err error
		rec, err = scan(tx.QueryRow(ctx, `
			INSERT INTO webauthn_credentials (user_id,credential_id,public_key,sign_count,transports,name_enc,flags,aaguid,
				attestation_type,attestation_format)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING `+columns,
			userID, c.ID, c.PublicKey, int64(c.Authenticator.SignCount), transportsOf(*c), nameEnc, int16(c.Flags.MsgpByte()),
			c.Authenticator.AAGUID, c.AttestationType, c.AttestationFormat))
		if err != nil || codeHashes == nil {
			return err
		}
		return replaceCodes(ctx, tx, userID, codeHashes)
	})
	if dberr.IsUnique(err) {
		return nil, ErrPasskeyRejected // credential id already registered (to anyone)
	}
	return rec, err
}

// Touch saves what a successful sign-in changed: the signature counter, the backup flags and the time.
func (r *Repository) Touch(ctx context.Context, c *webauthn.Credential) error {
	_, err := r.db.Exec(ctx, `UPDATE webauthn_credentials SET sign_count=$2, flags=$3, last_used_at=now() WHERE credential_id=$1`,
		c.ID, int64(c.Authenticator.SignCount), int16(c.Flags.MsgpByte()))
	return err
}

// Delete removes one passkey. It refuses to remove the last one unless the account keeps another way
// to pass the second step (authenticator app or unused recovery codes). The user's rows are locked, so
// two concurrent deletes can't both see "one other passkey left" and remove both.
func (r *Repository) Delete(ctx context.Context, userID, id uuid.UUID) (nameEnc string, err error) {
	err = pgx.BeginFunc(ctx, r.db, func(tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `SELECT id,name_enc FROM webauthn_credentials WHERE user_id=$1 FOR UPDATE`, userID)
		if err != nil {
			return err
		}
		found, total := false, 0
		for rows.Next() {
			var rid uuid.UUID
			var name string
			if err := rows.Scan(&rid, &name); err != nil {
				rows.Close()
				return err
			}
			total++
			if rid == id {
				found, nameEnc = true, name
			}
		}
		rows.Close()
		if err := rows.Err(); err != nil {
			return err
		}
		if !found {
			return ErrPasskeyNotFound
		}
		if total == 1 {
			var other bool
			if err := tx.QueryRow(ctx, `
				SELECT u.totp_secret_enc IS NOT NULL
				    OR EXISTS (SELECT 1 FROM mfa_recovery_codes c WHERE c.user_id=u.id AND c.used_at IS NULL)
				FROM users u WHERE u.id=$1`, userID).Scan(&other); err != nil {
				return err
			}
			if !other {
				return ErrLastPasskey
			}
		}
		_, err = tx.Exec(ctx, `DELETE FROM webauthn_credentials WHERE id=$1 AND user_id=$2`, id, userID)
		return err
	})
	return nameEnc, err
}

func (r *Repository) ReplaceRecoveryCodes(ctx context.Context, userID uuid.UUID, codeHashes [][]byte) error {
	return pgx.BeginFunc(ctx, r.db, func(tx pgx.Tx) error { return replaceCodes(ctx, tx, userID, codeHashes) })
}

// replaceCodes writes the shared recovery code set (the same table two-factor with an app uses).
func replaceCodes(ctx context.Context, tx pgx.Tx, userID uuid.UUID, hashes [][]byte) error {
	if _, err := tx.Exec(ctx, `DELETE FROM mfa_recovery_codes WHERE user_id=$1`, userID); err != nil {
		return err
	}
	for _, h := range hashes {
		if _, err := tx.Exec(ctx, `INSERT INTO mfa_recovery_codes (user_id, code_hash) VALUES ($1,$2)`, userID, h); err != nil {
			return err
		}
	}
	return nil
}
