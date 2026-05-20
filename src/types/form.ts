export interface FormValues {
  email: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean | null;
}

export interface FormErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
  termsAccepted?: string;
}

export interface TouchedFields {
  email: boolean;
  password: boolean;
  confirmPassword: boolean;
  termsAccepted: boolean;
}