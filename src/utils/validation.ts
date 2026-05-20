import { FormValues, FormErrors } from '../types/form';

export const validateEmail = (email: string): string | undefined => {
  if (!email) {
    return 'L\'email è obbligatoria';
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return 'Inserisci un indirizzo email valido';
  }
  
  return undefined;
};

export const validatePassword = (password: string): string | undefined => {
  if (!password) {
    return 'La password è obbligatoria';
  }
  
  if (password.length < 8) {
    return 'La password deve contenere almeno 8 caratteri';
  }
  
  if (!/[a-z]/.test(password)) {
    return 'La password deve contenere almeno una lettera minuscola';
  }
  
  if (!/[A-Z]/.test(password)) {
    return 'La password deve contenere almeno una lettera maiuscola';
  }
  
  if (!/[0-9]/.test(password)) {
    return 'La password deve contenere almeno un numero';
  }
  
  if (!/[^a-zA-Z0-9\s]/.test(password)) {
    return 'La password deve contenere almeno un simbolo speciale';
  }
  
  return undefined;
};

export const validateConfirmPassword = (
  confirmPassword: string, 
  password: string
): string | undefined => {
  if (!confirmPassword) {
    return 'La conferma della password è obbligatoria';
  }
  
  if (confirmPassword.length < 8) {
    return 'La conferma della password deve contenere almeno 8 caratteri';
  }
  
  if (!/[a-z]/.test(confirmPassword)) {
    return 'La conferma della password deve contenere almeno una lettera minuscola';
  }
  
  if (!/[A-Z]/.test(confirmPassword)) {
    return 'La conferma della password deve contenere almeno una lettera maiuscola';
  }
  
  if (!/[0-9]/.test(confirmPassword)) {
    return 'La conferma della password deve contenere almeno un numero';
  }
  
  if (!/[^a-zA-Z0-9\s]/.test(confirmPassword)) {
    return 'La conferma della password deve contenere almeno un simbolo speciale';
  }
  
  if (confirmPassword !== password) {
    return 'Le password non corrispondono';
  }
  
  return undefined;
};

export const validateTermsAccepted = (termsAccepted: boolean | null): string | undefined => {
  if (termsAccepted === null || termsAccepted === false) {
    return 'Devi accettare i Termini d\'uso e la Normativa sulla privacy';
  }
  
  return undefined;
};

export const validateForm = (values: FormValues): FormErrors => {
  const errors: FormErrors = {};
  
  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;
  
  const passwordError = validatePassword(values.password);
  if (passwordError) errors.password = passwordError;
  
  const confirmPasswordError = validateConfirmPassword(values.confirmPassword, values.password);
  if (confirmPasswordError) errors.confirmPassword = confirmPasswordError;
  
  const termsError = validateTermsAccepted(values.termsAccepted);
  if (termsError) errors.termsAccepted = termsError;
  
  return errors;
};