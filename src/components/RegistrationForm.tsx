import { useState, FormEvent } from 'react';
import { FormValues, FormErrors, TouchedFields } from '../types/form';
import { validateEmail, validatePassword, validateConfirmPassword, validateTermsAccepted } from '../utils/validation';

const initialState: FormValues = {
  email: '',
  password: '',
  confirmPassword: '',
  termsAccepted: null
};

const initialTouched: TouchedFields = {
  email: false,
  password: false,
  confirmPassword: false,
  termsAccepted: false
};

export default function RegistrationForm() {
  const [values, setValues] = useState<FormValues>(initialState);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<TouchedFields>(initialTouched);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validateField = (name: keyof FormValues, value: string | boolean | null) => {
    switch (name) {
      case 'email':
        return validateEmail(value as string);
      case 'password':
        return validatePassword(value as string);
      case 'confirmPassword':
        return validateConfirmPassword(value as string, values.password);
      case 'termsAccepted':
        return validateTermsAccepted(value as boolean | null);
      default:
        return undefined;
    }
  };

  const updateErrorState = (name: keyof FormValues, error: string | undefined) => {
    setErrors(prev => {
      const next = { ...prev };
      if (error) {
        next[name as keyof FormErrors] = error;
      } else {
        delete next[name as keyof FormErrors];
      }
      return next;
    });
  };

  const markAllAsTouched = () => {
    setTouched({
      email: true,
      password: true,
      confirmPassword: true,
      termsAccepted: true
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const fieldName = name as keyof FormValues;
    
    let newValue: string | boolean | null;
    if (type === 'radio') {
      newValue = fieldName === 'termsAccepted' ? value === 'accepted' : value;
    } else {
      newValue = value;
    }

    const updatedValues = {
      ...values,
      [fieldName]: newValue
    };

    setValues(updatedValues);

    // Marca tutti i campi come toccati contemporaneamente per illuminarli insieme
    markAllAsTouched();

    const error = validateField(fieldName, newValue);
    updateErrorState(fieldName, error);

    // Se cambia la password, re-valida anche la conferma password
    if (fieldName === 'password') {
      const confirmError = validateConfirmPassword(updatedValues.confirmPassword, newValue as string);
      updateErrorState('confirmPassword', confirmError);
    }
  };

  const handleFocus = () => {
    markAllAsTouched();
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const fieldName = name as keyof FormValues;
    
    let fieldValue: string | boolean | null;
    if (type === 'radio') {
      fieldValue = fieldName === 'termsAccepted' ? value === 'accepted' : value;
    } else {
      fieldValue = value;
    }

    markAllAsTouched();

    const error = validateField(fieldName, fieldValue);
    updateErrorState(fieldName, error);

    // Se si sfoca la password, re-valida anche la conferma password
    if (fieldName === 'password') {
      const confirmError = validateConfirmPassword(values.confirmPassword, fieldValue as string);
      updateErrorState('confirmPassword', confirmError);
    }
  };

  const isFormValid = (): boolean => {
    // Controlla che tutti i campi siano stati visitati almeno una volta (toccati)
    const allFieldsTouched = touched.email && touched.password && touched.confirmPassword && touched.termsAccepted;
    
    // Controlla che non ci siano errori
    const noErrors = !errors.email && !errors.password && !errors.confirmPassword && !errors.termsAccepted;
    
    // Controlla che tutti i campi obbligatori siano compilati
    const allFieldsFilled = 
      values.email !== '' && 
      values.password !== '' && 
      values.confirmPassword !== '' && 
      values.termsAccepted === true;
    
    return allFieldsTouched && noErrors && allFieldsFilled;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    // Marca tutti i campi come toccati
    const allTouched: TouchedFields = {
      email: true,
      password: true,
      confirmPassword: true,
      termsAccepted: true
    };
    setTouched(allTouched);
    
    // Valida tutti i campi
    const emailError = validateEmail(values.email);
    const passwordError = validatePassword(values.password);
    const confirmPasswordError = validateConfirmPassword(values.confirmPassword, values.password);
    const termsError = validateTermsAccepted(values.termsAccepted);
    
    const formErrors: FormErrors = {};
    if (emailError) formErrors.email = emailError;
    if (passwordError) formErrors.password = passwordError;
    if (confirmPasswordError) formErrors.confirmPassword = confirmPasswordError;
    if (termsError) formErrors.termsAccepted = termsError;
    
    setErrors(formErrors);
    
    // Se non ci sono errori, procedi con l'invio al backend
    if (Object.keys(formErrors).length === 0) {
      setIsSubmitting(true);
      setSubmitError(null);
      
      try {
        const response = await fetch('/api/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(values),
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
          setIsSubmitted(true);
        } else {
          // Se ci sono errori specifici restituiti dal backend (es. email duplicata)
          if (data.errors) {
            setErrors(prev => ({ ...prev, ...data.errors }));
          } else {
            setSubmitError(data.message || 'Errore durante la registrazione. Riprova più tardi.');
          }
        }
      } catch (err) {
        console.error('Errore di connessione:', err);
        setSubmitError('Impossibile connettersi al server. Assicurati che il backend sia attivo sulla porta 3001.');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const showError = (fieldName: keyof FormValues): boolean => {
    return !!touched[fieldName] && !!errors[fieldName as keyof FormErrors];
  };

  // Calcolo dei criteri password in tempo reale
  const criteria = {
    length: values.password.length >= 8,
    lowercase: /[a-z]/.test(values.password),
    uppercase: /[A-Z]/.test(values.password),
    number: /[0-9]/.test(values.password),
    symbol: /[^a-zA-Z0-9\s]/.test(values.password)
  };

  // Schermata di successo custom al posto dell'alert
  if (isSubmitted) {
    return (
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 shadow-2xl rounded-2xl p-8 w-full max-w-md relative z-10 text-center transition-all duration-300">
        {/* Icona di successo animata */}
        <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-emerald-500/10 border border-emerald-500/30 mb-6 shadow-lg shadow-emerald-500/5">
          <svg className="h-10 w-10 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        
        <h3 className="text-2xl font-extrabold bg-linear-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent mb-3">
          Registrazione Completata!
        </h3>
        
        <p className="text-sm text-slate-300 mb-2 font-medium">
          I tuoi dati sono stati salvati nel database locale.
        </p>
        
        <div className="my-6 p-4 rounded-xl bg-slate-950/40 border border-slate-800/60 text-left space-y-2.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500 font-semibold uppercase tracking-wider">Email registrata</span>
            <span className="text-indigo-300 font-mono select-all font-medium">{values.email.toLowerCase()}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500 font-semibold uppercase tracking-wider">Termini & Privacy</span>
            <span className="text-emerald-400 font-medium flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
              Accettato
            </span>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 italic mb-6 leading-relaxed">
          La conferma di ricezione dei dati e la cifratura SHA-256 sono visibili sulla console di controllo del backend.
        </p>

        <button
          onClick={() => {
            setValues(initialState);
            setErrors({});
            setTouched(initialTouched);
            setSubmitError(null);
            setIsSubmitted(false);
          }}
          className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 px-4 rounded-xl text-sm border border-slate-700/50 hover:border-slate-600 transition-all duration-200 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
        >
          Registra un altro account
        </button>
      </div>
    );
  }

  return (
    <form 
      onSubmit={handleSubmit} 
      className="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 shadow-2xl rounded-2xl p-8 w-full max-w-md relative z-10 transition-all duration-300 hover:border-slate-700/50" 
      noValidate
    >
      {/* Testata */}
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-extrabold tracking-tight bg-linear-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
          Crea il tuo account
        </h2>
        <p className="text-xs text-slate-400 mt-2 font-medium">
          Compila tutti i campi obbligatori per registrarti
        </p>
      </div>

      {/* Errore Generico di Connessione/Submit */}
      {submitError && (
        <div className="mb-5 p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-start gap-2.5">
          <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="font-semibold mb-0.5">Errore di Registrazione</p>
            <p className="text-slate-400 font-normal leading-relaxed">{submitError}</p>
          </div>
        </div>
      )}
      
      {/* Campo Email */}
      <div className="mb-5">
        <label htmlFor="email" className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
          Indirizzo Email <span className="text-indigo-400">*</span>
        </label>
        <input
          type="email"
          id="email"
          name="email"
          value={values.email}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={isSubmitting}
          className={`w-full bg-slate-950/40 border rounded-xl py-3 px-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 transition-all duration-200 ${
            showError('email') 
              ? 'border-rose-500/50 focus:ring-rose-500/20 focus:border-rose-500' 
              : 'border-slate-800 focus:ring-indigo-500/20 focus:border-indigo-500'
          }`}
          placeholder="nome@esempio.com"
        />
        {showError('email') && (
          <p className="text-rose-400 text-xs mt-1.5 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{errors.email}</span>
          </p>
        )}
      </div>

      {/* Campo Password */}
      <div className="mb-5">
        <label htmlFor="password" className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
          Password <span className="text-indigo-400">*</span>
        </label>
        <input
          type="password"
          id="password"
          name="password"
          value={values.password}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={isSubmitting}
          className={`w-full bg-slate-950/40 border rounded-xl py-3 px-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 transition-all duration-200 ${
            showError('password') 
              ? 'border-rose-500/50 focus:ring-rose-500/20 focus:border-rose-500' 
              : 'border-slate-800 focus:ring-indigo-500/20 focus:border-indigo-500'
          }`}
          placeholder="Inserisci password complessa"
        />
        {showError('password') && (
          <p className="text-rose-400 text-xs mt-1.5 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{errors.password}</span>
          </p>
        )}
        
        {/* checklist visiva per i criteri */}
        <div className="mt-3 space-y-1 bg-slate-950/30 p-3 rounded-xl border border-slate-800/40">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Requisiti password:</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${criteria.length ? 'bg-emerald-500 shadow-sm shadow-emerald-500' : 'bg-slate-700'}`}></span>
              <span className={`transition-colors duration-200 ${criteria.length ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>Min. 8 caratteri</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${criteria.uppercase ? 'bg-emerald-500 shadow-sm shadow-emerald-500' : 'bg-slate-700'}`}></span>
              <span className={`transition-colors duration-200 ${criteria.uppercase ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>Lettera maiuscola</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${criteria.lowercase ? 'bg-emerald-500 shadow-sm shadow-emerald-500' : 'bg-slate-700'}`}></span>
              <span className={`transition-colors duration-200 ${criteria.lowercase ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>Lettera minuscola</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${criteria.number ? 'bg-emerald-500 shadow-sm shadow-emerald-500' : 'bg-slate-700'}`}></span>
              <span className={`transition-colors duration-200 ${criteria.number ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>Un numero</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] col-span-2">
              <span className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${criteria.symbol ? 'bg-emerald-500 shadow-sm shadow-emerald-500' : 'bg-slate-700'}`}></span>
              <span className={`transition-colors duration-200 ${criteria.symbol ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>Un simbolo speciale (!@#$...)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Campo Conferma Password */}
      <div className="mb-5">
        <label htmlFor="confirmPassword" className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
          Conferma Password <span className="text-indigo-400">*</span>
        </label>
        <input
          type="password"
          id="confirmPassword"
          name="confirmPassword"
          value={values.confirmPassword}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={isSubmitting}
          className={`w-full bg-slate-950/40 border rounded-xl py-3 px-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 transition-all duration-200 ${
            showError('confirmPassword') 
              ? 'border-rose-500/50 focus:ring-rose-500/20 focus:border-rose-500' 
              : 'border-slate-800 focus:ring-indigo-500/20 focus:border-indigo-500'
          }`}
          placeholder="Ripeti la password"
        />
        {showError('confirmPassword') && (
          <p className="text-rose-400 text-xs mt-1.5 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{errors.confirmPassword}</span>
          </p>
        )}
      </div>

      {/* Campo Termini e Condizioni */}
      <div className="mb-8">
        <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
          Termini d'uso e Privacy <span className="text-indigo-400">*</span>
        </label>
        
        <div className="grid grid-cols-2 gap-3">
          <label className={`flex items-center justify-center p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all duration-200 ${
            values.termsAccepted === true
              ? 'bg-indigo-500/10 border-indigo-500 text-indigo-300'
              : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:border-slate-700'
          }`}>
            <input
              type="radio"
              name="termsAccepted"
              value="accepted"
              checked={values.termsAccepted === true}
              onChange={handleChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              disabled={isSubmitting}
              className="sr-only"
            />
            <span className="flex items-center gap-1.5">
              {values.termsAccepted === true && (
                <svg className="w-3.5 h-3.5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
              Accetto
            </span>
          </label>
          <label className={`flex items-center justify-center p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all duration-200 ${
            values.termsAccepted === false
              ? 'bg-rose-500/10 border-rose-500/50 text-rose-300'
              : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:border-slate-700'
          }`}>
            <input
              type="radio"
              name="termsAccepted"
              value="rejected"
              checked={values.termsAccepted === false}
              onChange={handleChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              disabled={isSubmitting}
              className="sr-only"
            />
            <span className="flex items-center gap-1.5">
              {values.termsAccepted === false && (
                <svg className="w-3.5 h-3.5 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
              Non accetto
            </span>
          </label>
        </div>
        {showError('termsAccepted') && (
          <p className="text-rose-400 text-xs mt-1.5 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{errors.termsAccepted}</span>
          </p>
        )}
      </div>

      {/* Pulsante di Invio */}
      <div>
        <button
          type="submit"
          disabled={!isFormValid() || isSubmitting}
          className={`w-full font-bold py-3 px-4 rounded-xl text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
            isFormValid() && !isSubmitting
              ? 'bg-linear-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0'
              : 'bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed opacity-50'
          }`}
        >
          {isSubmitting ? (
            <>
              <svg className="animate-spin h-4 w-4 text-indigo-200" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Elaborazione...</span>
            </>
          ) : (
            <span>Registrati</span>
          )}
        </button>
      </div>
    </form>
  );
}