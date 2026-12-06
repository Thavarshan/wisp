export type ExpirationOption = {
  value: string;
  label: string;
  seconds: number;
};

export type CreateSecretResponse = {
  secret_id: string;
  revocation_token: string;
  share_url: string;
  expires_at: string;
  expiration: Pick<ExpirationOption, 'value' | 'label'>;
};

export type SecretMetadata = {
  secret_id: string;
  has_password: boolean;
  expires_at: string;
};

export type ApiError = {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string[]>;
  };
};
