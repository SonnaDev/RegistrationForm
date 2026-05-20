import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Database configuration
const DB_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DB_DIR, 'users.json');

// Assicurati che la cartella data esista
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Assicurati che il file database esista e sia inizializzato come array
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2), 'utf8');
}

// Helper per cifrare la password in SHA-256
const hashPassword = (password) => {
  return crypto.createHash('sha256').update(password).digest('hex');
};

// Validatore email semplice
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Validatore password
const isValidPassword = (password) => {
  if (!password || password.length < 8) return false;
  if (!/[a-z]/.test(password)) return false;
  if (!/[A-Z]/.test(password)) return false;
  if (!/[0-9]/.test(password)) return false;
  if (!/[^a-zA-Z0-9\s]/.test(password)) return false;
  return true;
};

// Endpoint di Registrazione
app.post('/api/register', (req, res) => {
  const { email, password, confirmPassword, termsAccepted } = req.body;

  const errors = {};

  // Validazione Email
  if (!email) {
    errors.email = "L'email è obbligatoria";
  } else if (!isValidEmail(email)) {
    errors.email = 'Inserisci un indirizzo email valido';
  }

  // Validazione Password
  if (!password) {
    errors.password = 'La password è obbligatoria';
  } else if (!isValidPassword(password)) {
    errors.password = 'La password deve rispettare tutti i criteri di sicurezza';
  }

  // Validazione Conferma Password
  if (!confirmPassword) {
    errors.confirmPassword = 'La conferma della password è obbligatoria';
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Le password non corrispondono';
  }

  // Validazione Termini
  if (termsAccepted !== true) {
    errors.termsAccepted = "Devi accettare i Termini d'uso e la Normativa sulla privacy";
  }

  // Se ci sono errori, rispondi con 400 Bad Request
  if (Object.keys(errors).length > 0) {
    console.log(`\x1b[31m[BACKEND VALIDATION ERROR]\x1b[0m Tentativo fallito di registrazione per ${email || 'email non fornita'}`);
    return res.status(400).json({ success: false, errors });
  }

  try {
    // Leggi gli utenti esistenti
    const fileData = fs.readFileSync(DB_FILE, 'utf8');
    const users = JSON.parse(fileData);

    // Controlla se l'email esiste già
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      console.log(`\x1b[31m[BACKEND REGISTRATION DUPLICATE]\x1b[0m Email già registrata: ${email}`);
      return res.status(400).json({ 
        success: false, 
        errors: { email: 'Questo indirizzo email è già registrato' } 
      });
    }

    // Crea il nuovo record utente
    const newUser = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 9),
      email: email.toLowerCase(),
      passwordHash: hashPassword(password),
      termsAccepted,
      createdAt: new Date().toISOString()
    };

    // Aggiungi al database locale
    users.push(newUser);
    fs.writeFileSync(DB_FILE, JSON.stringify(users, null, 2), 'utf8');

    // Stampa il messaggio di conferma nel backend (in verde)
    console.log('\x1b[32m%s\x1b[0m', `[BACKEND SUCCESS] Registrazione completata con successo!`);
    console.log(`  - Utente ID:  ${newUser.id}`);
    console.log(`  - Email:      ${newUser.email}`);
    console.log(`  - Data/Ora:   ${newUser.createdAt}`);
    console.log(`  - Hash Pass:  ${newUser.passwordHash}\n`);

    // Rispondi al client con successo
    return res.status(200).json({ 
      success: true, 
      message: 'Utente registrato con successo nel database backend!' 
    });

  } catch (error) {
    console.error(`\x1b[31m[BACKEND EXCEPTION]\x1b[0m Errore durante il salvataggio:`, error);
    return res.status(500).json({ 
      success: false, 
      message: 'Errore interno del server durante il salvataggio dei dati.' 
    });
  }
});

// Avvia il Server
app.listen(PORT, () => {
  console.log(`\x1b[36m%s\x1b[0m`, `[SERVER] Backend in ascolto sulla porta ${PORT}`);
  console.log(`[SERVER] Database JSON situato in: ${DB_FILE}\n`);
});
