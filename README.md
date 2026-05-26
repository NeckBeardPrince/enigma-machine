# Enigma Machine Simulator

An interactive, historically accurate Enigma I cipher machine simulator that runs entirely in the browser. Built with React, no build tools required.

**[Live Demo](https://neckbeardprince.github.io/enigma-machine/)** (update this URL after enabling GitHub Pages)

## How to Use

### Encrypting a Message

1. **Set your rotor positions** using the up/down arrows on each rotor (LEFT, MID, RIGHT). These act as the encryption key.
2. **Optionally configure the plugboard** (Steckerbrett) by clicking two letters to pair them. Each pair swaps those letters before and after the rotor stage. Up to 13 pairs are possible.
3. **Type your message** using your physical keyboard or by clicking the on-screen keys. Each keypress:
   - Lights up the encrypted letter on the lampboard (Lampenfeld)
   - Shows the signal path through the machine
   - Appends to the plaintext/ciphertext output in 5-letter groups

### Decrypting a Message

Enigma is **reciprocal**: encryption and decryption use the same process.

1. Reset the machine
2. Set the rotors and plugboard to the **exact same positions** used for encryption
3. Type in the ciphertext
4. The plaintext appears in the output

### Controls

| Control           | Action                                        |
| ----------------- | --------------------------------------------- |
| Rotor arrows      | Change starting position (A-Z)                |
| Rotor dropdown    | Swap between Rotors I-V                       |
| Plugboard letters | Click two letters to pair/unpair them         |
| RESET button      | Clear all output and restore default settings |

## How It Works

### The Encryption Path

Every keypress sends an electrical signal through five stages:

```
Input -> Plugboard -> Rotors (R->L) -> Reflector -> Rotors (L->R) -> Plugboard -> Output
```

1. **Plugboard (Steckerbrett):** Swaps paired letters. If A-K are paired, typing A enters the rotors as K.
2. **Rotors (forward pass):** The signal passes through three rotors right-to-left. Each rotor is a substitution cipher with fixed internal wiring.
3. **Reflector (Umkehrwalze B):** Bounces the signal back through the rotors on a different path. This is what makes the machine reciprocal, and also why a letter can never encrypt to itself.
4. **Rotors (return pass):** The signal passes back through all three rotors left-to-right, using the inverse wiring.
5. **Plugboard (return):** The same letter swap is applied again on the way out.

### Rotor Stepping

Before each keypress, the rotors advance like an odometer:

- The **right rotor** steps on every keypress
- When the right rotor passes its **notch position**, the middle rotor steps
- When the middle rotor is at its notch, **both** the middle and left rotors step (the "double-stepping" anomaly present in the real machine)

This means the substitution alphabet changes with every single letter typed.

### Historical Accuracy

This simulator uses the actual Enigma I specifications:

| Component   | Wiring                                  |
| ----------- | --------------------------------------- |
| Rotor I     | EKMFLGDQVZNTOWYHXUSPAIBRCJ (notch at Q) |
| Rotor II    | AJDKSIRUXBLHWTMCQGZNPYFVOE (notch at E) |
| Rotor III   | BDFHJLCPRTXVZNYEIWGAKMUSQO (notch at V) |
| Rotor IV    | ESOVPZJAYQUIRHXLNFTGKDCMWB (notch at J) |
| Rotor V     | VZBRGITYUPSDNHLXAWMJQOFECK (notch at Z) |
| Reflector B | YRUHQSLDPXNGOKMIEBFZCWVJAT              |

The keyboard uses the German QWERTZ layout, matching the original hardware.

## Hosting on GitHub Pages

Deployment is automated via GitHub Actions. On every push to `main`, the workflow uploads the site as a Pages artifact and deploys it.

1. Push this repo to GitHub
2. Go to **Settings > Pages**
3. Under "Build and deployment > Source", select **GitHub Actions**
4. Push to `main` (or trigger the workflow manually via the Actions tab)
5. Your site will be live at `https://<username>.github.io/enigma-machine/`

## Project Structure

```
enigma-machine/
  .github/workflows/deploy.yml   # GitHub Actions Pages deployment
  index.html                     # Self-contained static site (React + Babel via CDN)
  enigma.jsx                     # Source component (for reference/reuse in a React project)
  README.md
```

## License

MIT
