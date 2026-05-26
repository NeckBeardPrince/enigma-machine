import { useState, useCallback, useEffect, useRef } from "react";

// --- Enigma Machine Core Logic ---
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Historical rotor wirings (Enigma I)
const ROTOR_WIRINGS = {
  I: "EKMFLGDQVZNTOWYHXUSPAIBRCJ",
  II: "AJDKSIRUXBLHWTMCQGZNPYFVOE",
  III: "BDFHJLCPRTXVZNYEIWGAKMUSQO",
  IV: "ESOVPZJAYQUIRHXLNFTGKDCMWB",
  V: "VZBRGITYUPSDNHLXAWMJQOFECK",
};

const ROTOR_NOTCHES = { I: "Q", II: "E", III: "V", IV: "J", V: "Z" };

const REFLECTOR_B = "YRUHQSLDPXNGOKMIEBFZCWVJAT";

function mod(n, m) {
  return ((n % m) + m) % m;
}

function createRotor(name, position = 0, ringSetting = 0) {
  return {
    name,
    wiring: ROTOR_WIRINGS[name],
    notch: ROTOR_NOTCHES[name],
    position,
    ringSetting,
  };
}

function rotorForward(rotor, charIndex) {
  const shifted = mod(charIndex + rotor.position - rotor.ringSetting, 26);
  const out = ALPHABET.indexOf(rotor.wiring[shifted]);
  return mod(out - rotor.position + rotor.ringSetting, 26);
}

function rotorBackward(rotor, charIndex) {
  const shifted = mod(charIndex + rotor.position - rotor.ringSetting, 26);
  const out = rotor.wiring.indexOf(ALPHABET[shifted]);
  return mod(out - rotor.position + rotor.ringSetting, 26);
}

function reflect(charIndex) {
  return ALPHABET.indexOf(REFLECTOR_B[charIndex]);
}

function stepRotors(rotors) {
  const newRotors = rotors.map((r) => ({ ...r }));
  const middleAtNotch = ALPHABET[newRotors[1].position] === newRotors[1].notch;
  const rightAtNotch = ALPHABET[newRotors[2].position] === newRotors[2].notch;

  if (middleAtNotch) {
    newRotors[0].position = mod(newRotors[0].position + 1, 26);
    newRotors[1].position = mod(newRotors[1].position + 1, 26);
  }
  if (rightAtNotch) {
    newRotors[1].position = mod(newRotors[1].position + 1, 26);
  }
  newRotors[2].position = mod(newRotors[2].position + 1, 26);
  return newRotors;
}

function encryptChar(char, rotors, plugboard) {
  if (!ALPHABET.includes(char)) return null;
  let idx = ALPHABET.indexOf(char);
  const path = [{ stage: "input", letter: char, index: idx }];

  // Plugboard forward
  if (plugboard[char]) {
    idx = ALPHABET.indexOf(plugboard[char]);
    path.push({ stage: "plugboard", letter: ALPHABET[idx], index: idx });
  }

  // Rotors forward (right to left)
  for (let i = rotors.length - 1; i >= 0; i--) {
    idx = rotorForward(rotors[i], idx);
    path.push({
      stage: `rotor-${rotors[i].name}`,
      letter: ALPHABET[idx],
      index: idx,
    });
  }

  // Reflector
  idx = reflect(idx);
  path.push({ stage: "reflector", letter: ALPHABET[idx], index: idx });

  // Rotors backward (left to right)
  for (let i = 0; i < rotors.length; i++) {
    idx = rotorBackward(rotors[i], idx);
    path.push({
      stage: `rotor-${rotors[i].name}-back`,
      letter: ALPHABET[idx],
      index: idx,
    });
  }

  // Plugboard backward
  const outChar = ALPHABET[idx];
  if (plugboard[outChar]) {
    idx = ALPHABET.indexOf(plugboard[outChar]);
    path.push({ stage: "plugboard-back", letter: ALPHABET[idx], index: idx });
  }

  return { encrypted: ALPHABET[idx], path };
}

// --- UI Components ---

const KEYBOARD_ROWS = ["QWERTZUIO", "ASDFGHJK", "PYXCVBNML"];
// Lampboard uses same layout
const LAMP_ROWS = KEYBOARD_ROWS;

function RotorDisplay({
  rotor,
  label,
  onIncrement,
  onDecrement,
  onChangeRotor,
}) {
  const pos = ALPHABET[rotor.position];
  const prevPos = ALPHABET[mod(rotor.position - 1, 26)];
  const nextPos = ALPHABET[mod(rotor.position + 1, 26)];

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontFamily: "'IBM Plex Mono', monospace",
          color: "#b8a04a",
          letterSpacing: 2,
          textTransform: "uppercase",
          marginBottom: 2,
        }}
      >
        {label}
      </div>
      <select
        value={rotor.name}
        onChange={(e) => onChangeRotor(e.target.value)}
        style={{
          background: "#2a2a1e",
          color: "#b8a04a",
          border: "1px solid #5a5230",
          borderRadius: 3,
          padding: "2px 4px",
          fontSize: 10,
          fontFamily: "'IBM Plex Mono', monospace",
          cursor: "pointer",
          marginBottom: 4,
          textAlign: "center",
        }}
      >
        {Object.keys(ROTOR_WIRINGS).map((k) => (
          <option key={k} value={k}>
            Rotor {k}
          </option>
        ))}
      </select>
      <button onClick={onIncrement} style={smallBtnStyle}>
        &#9650;
      </button>
      <div
        style={{
          width: 48,
          height: 72,
          background:
            "linear-gradient(180deg, #1a1a12 0%, #2d2d1e 20%, #3a3a28 50%, #2d2d1e 80%, #1a1a12 100%)",
          border: "2px solid #5a5230",
          borderRadius: 6,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          boxShadow:
            "inset 0 0 12px rgba(0,0,0,0.6), 0 2px 8px rgba(0,0,0,0.4)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            fontSize: 11,
            color: "#5a5230",
            fontFamily: "'IBM Plex Mono', monospace",
            opacity: 0.5,
          }}
        >
          {prevPos}
        </div>
        <div
          style={{
            fontSize: 26,
            color: "#d4c34a",
            fontFamily: "'IBM Plex Mono', monospace",
            fontWeight: 700,
            textShadow: "0 0 8px rgba(212,195,74,0.4)",
            borderTop: "1px solid #5a5230",
            borderBottom: "1px solid #5a5230",
            width: "100%",
            textAlign: "center",
            padding: "2px 0",
            background: "rgba(90,82,48,0.15)",
          }}
        >
          {pos}
        </div>
        <div
          style={{
            fontSize: 11,
            color: "#5a5230",
            fontFamily: "'IBM Plex Mono', monospace",
            opacity: 0.5,
          }}
        >
          {nextPos}
        </div>
      </div>
      <button onClick={onDecrement} style={smallBtnStyle}>
        &#9660;
      </button>
    </div>
  );
}

const smallBtnStyle = {
  background: "linear-gradient(180deg, #4a4430, #2d2d1e)",
  border: "1px solid #5a5230",
  borderRadius: 3,
  color: "#b8a04a",
  cursor: "pointer",
  width: 32,
  height: 20,
  fontSize: 10,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
};

function Plugboard({ plugboard, onToggle, activeIn, activeOut }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
      }}
    >
      <div
        style={{
          fontSize: 10,
          color: "#b8a04a",
          fontFamily: "'IBM Plex Mono', monospace",
          letterSpacing: 2,
        }}
      >
        STECKERBRETT
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 4,
          maxWidth: 370,
        }}
      >
        {ALPHABET.split("").map((letter) => {
          const paired = plugboard[letter];
          const isActive = activeIn === letter || activeOut === letter;
          return (
            <div
              key={letter}
              onClick={() => onToggle(letter)}
              style={{
                width: 28,
                height: 32,
                borderRadius: 14,
                background: paired
                  ? "radial-gradient(circle, #5a4a10, #3a3218)"
                  : "radial-gradient(circle, #2a2a1e, #1a1a12)",
                border: isActive
                  ? "2px solid #ffd700"
                  : paired
                    ? "2px solid #8a7a30"
                    : "1px solid #3a3a28",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "all 0.15s",
                boxShadow: isActive
                  ? "0 0 8px rgba(255,215,0,0.5)"
                  : paired
                    ? "inset 0 0 6px rgba(138,122,48,0.3)"
                    : "none",
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  color: isActive ? "#ffd700" : paired ? "#d4c34a" : "#6a6a50",
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontWeight: 600,
                }}
              >
                {letter}
              </span>
              {paired && (
                <span style={{ fontSize: 7, color: "#8a7a30" }}>{paired}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Lampboard({ activeLamp }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
      }}
    >
      <div
        style={{
          fontSize: 10,
          color: "#b8a04a",
          fontFamily: "'IBM Plex Mono', monospace",
          letterSpacing: 2,
        }}
      >
        LAMPENFELD
      </div>
      {LAMP_ROWS.map((row, ri) => (
        <div
          key={ri}
          style={{ display: "flex", gap: 4, justifyContent: "center" }}
        >
          {row.split("").map((letter) => {
            const isLit = activeLamp === letter;
            return (
              <div
                key={letter}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: isLit
                    ? "radial-gradient(circle at 40% 35%, #fff8c0, #ffd700 40%, #b8960a 100%)"
                    : "radial-gradient(circle at 40% 35%, #3a3828, #2a2a1e 60%, #1a1a12)",
                  border: isLit ? "2px solid #ffd700" : "1px solid #3a3a28",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.1s",
                  boxShadow: isLit
                    ? "0 0 16px rgba(255,215,0,0.6), 0 0 4px rgba(255,215,0,0.8)"
                    : "inset 0 1px 3px rgba(0,0,0,0.4)",
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontWeight: 700,
                    color: isLit ? "#2a1a00" : "#5a5a40",
                  }}
                >
                  {letter}
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Keyboard({ onKeyPress, pressedKey }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
      }}
    >
      <div
        style={{
          fontSize: 10,
          color: "#b8a04a",
          fontFamily: "'IBM Plex Mono', monospace",
          letterSpacing: 2,
        }}
      >
        TASTATUR
      </div>
      {KEYBOARD_ROWS.map((row, ri) => (
        <div
          key={ri}
          style={{ display: "flex", gap: 4, justifyContent: "center" }}
        >
          {row.split("").map((letter) => {
            const isPressed = pressedKey === letter;
            return (
              <button
                key={letter}
                onMouseDown={() => onKeyPress(letter)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: isPressed
                    ? "linear-gradient(180deg, #2a2410, #1a1a0e)"
                    : "linear-gradient(180deg, #4a4430, #2d2818)",
                  border: isPressed ? "2px solid #8a7a30" : "1px solid #5a5230",
                  color: isPressed ? "#ffd700" : "#c8b84a",
                  fontSize: 13,
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.08s",
                  boxShadow: isPressed
                    ? "inset 0 2px 4px rgba(0,0,0,0.5)"
                    : "0 2px 4px rgba(0,0,0,0.3)",
                  transform: isPressed ? "translateY(1px)" : "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 0,
                }}
              >
                {letter}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// --- Main App ---
export default function EnigmaMachine() {
  const [rotors, setRotors] = useState([
    createRotor("I", 0, 0),
    createRotor("II", 0, 0),
    createRotor("III", 0, 0),
  ]);
  const [plugboard, setPlugboard] = useState({});
  const [plugSelection, setPlugSelection] = useState(null);
  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [activeLamp, setActiveLamp] = useState(null);
  const [pressedKey, setPressedKey] = useState(null);
  const [lastPath, setLastPath] = useState(null);
  const lampTimeout = useRef(null);
  const outputRef = useRef(null);

  const handleKeyPress = useCallback(
    (letter) => {
      setPressedKey(letter);
      const stepped = stepRotors(rotors);
      setRotors(stepped);
      const result = encryptChar(letter, stepped, plugboard);
      if (result) {
        setInputText((prev) => prev + letter);
        setOutputText((prev) => prev + result.encrypted);
        setActiveLamp(result.encrypted);
        setLastPath(result.path);
        if (lampTimeout.current) clearTimeout(lampTimeout.current);
        lampTimeout.current = setTimeout(() => {
          setActiveLamp(null);
          setPressedKey(null);
        }, 300);
      }
      setTimeout(() => {
        if (outputRef.current) {
          outputRef.current.scrollTop = outputRef.current.scrollHeight;
        }
      }, 10);
    },
    [rotors, plugboard],
  );

  // Physical keyboard support
  useEffect(() => {
    const handler = (e) => {
      const key = e.key.toUpperCase();
      if (ALPHABET.includes(key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        handleKeyPress(key);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleKeyPress]);

  const handlePlugToggle = (letter) => {
    if (plugSelection === null) {
      if (plugboard[letter]) {
        const paired = plugboard[letter];
        const newPB = { ...plugboard };
        delete newPB[letter];
        delete newPB[paired];
        setPlugboard(newPB);
      } else {
        setPlugSelection(letter);
      }
    } else if (plugSelection === letter) {
      setPlugSelection(null);
    } else {
      if (plugboard[letter]) {
        setPlugSelection(null);
        return;
      }
      const newPB = {
        ...plugboard,
        [plugSelection]: letter,
        [letter]: plugSelection,
      };
      setPlugboard(newPB);
      setPlugSelection(null);
    }
  };

  const handleRotorChange = (index, name) => {
    const newRotors = [...rotors];
    newRotors[index] = createRotor(
      name,
      newRotors[index].position,
      newRotors[index].ringSetting,
    );
    setRotors(newRotors);
  };

  const handleRotorIncrement = (index) => {
    const newRotors = [...rotors];
    newRotors[index] = {
      ...newRotors[index],
      position: mod(newRotors[index].position + 1, 26),
    };
    setRotors(newRotors);
  };

  const handleRotorDecrement = (index) => {
    const newRotors = [...rotors];
    newRotors[index] = {
      ...newRotors[index],
      position: mod(newRotors[index].position - 1, 26),
    };
    setRotors(newRotors);
  };

  const handleReset = () => {
    setRotors([
      createRotor("I", 0, 0),
      createRotor("II", 0, 0),
      createRotor("III", 0, 0),
    ]);
    setPlugboard({});
    setInputText("");
    setOutputText("");
    setActiveLamp(null);
    setPressedKey(null);
    setLastPath(null);
    setPlugSelection(null);
  };

  // Format text in 5-letter groups
  const formatText = (text) => {
    return text.match(/.{1,5}/g)?.join(" ") || "";
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "linear-gradient(170deg, #0e0e08 0%, #1a1a12 40%, #12120c 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "20px 12px",
        fontFamily: "'IBM Plex Mono', monospace",
      }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=Playfair+Display:wght@700;900&display=swap"
        rel="stylesheet"
      />

      {/* Title */}
      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <h1
          style={{
            fontFamily: "'Playfair Display', serif",
            fontWeight: 900,
            fontSize: 28,
            color: "#d4c34a",
            letterSpacing: 4,
            margin: 0,
            textShadow: "0 0 20px rgba(212,195,74,0.2)",
          }}
        >
          ENIGMA
        </h1>
        <div
          style={{
            fontSize: 9,
            color: "#5a5230",
            letterSpacing: 6,
            marginTop: 2,
          }}
        >
          CHIFFRIERMASCHINE
        </div>
      </div>

      {/* Machine body */}
      <div
        style={{
          background: "linear-gradient(180deg, #22221a 0%, #1e1e16 100%)",
          border: "1px solid #3a3a28",
          borderRadius: 12,
          padding: "16px 16px 20px",
          maxWidth: 420,
          width: "100%",
          boxShadow:
            "0 8px 32px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.03)",
        }}
      >
        {/* Rotors */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 20,
            marginBottom: 16,
            padding: "12px 0",
            borderBottom: "1px solid #2a2a1e",
          }}
        >
          {["LEFT", "MID", "RIGHT"].map((label, i) => (
            <RotorDisplay
              key={i}
              rotor={rotors[i]}
              label={label}
              onIncrement={() => handleRotorIncrement(i)}
              onDecrement={() => handleRotorDecrement(i)}
              onChangeRotor={(name) => handleRotorChange(i, name)}
            />
          ))}
        </div>

        {/* Lampboard */}
        <div style={{ marginBottom: 12 }}>
          <Lampboard activeLamp={activeLamp} />
        </div>

        {/* Keyboard */}
        <div style={{ marginBottom: 14 }}>
          <Keyboard onKeyPress={handleKeyPress} pressedKey={pressedKey} />
        </div>

        {/* Plugboard */}
        <div
          style={{
            borderTop: "1px solid #2a2a1e",
            paddingTop: 12,
            marginBottom: 12,
          }}
        >
          <Plugboard
            plugboard={plugboard}
            onToggle={handlePlugToggle}
            activeIn={pressedKey}
            activeOut={activeLamp}
          />
          {plugSelection && (
            <div
              style={{
                textAlign: "center",
                marginTop: 6,
                fontSize: 10,
                color: "#8a7a30",
              }}
            >
              Pair {plugSelection} with...
            </div>
          )}
        </div>

        {/* Signal path */}
        {lastPath && (
          <div
            style={{
              borderTop: "1px solid #2a2a1e",
              paddingTop: 10,
              marginBottom: 10,
            }}
          >
            <div
              style={{
                fontSize: 9,
                color: "#5a5230",
                letterSpacing: 2,
                marginBottom: 6,
                textAlign: "center",
              }}
            >
              SIGNAL PATH
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 2,
                alignItems: "center",
              }}
            >
              {lastPath.map((step, i) => (
                <span
                  key={i}
                  style={{ display: "flex", alignItems: "center", gap: 2 }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 5px",
                      borderRadius: 3,
                      fontSize: 10,
                      fontWeight: 700,
                      background:
                        step.stage === "reflector"
                          ? "rgba(212,100,50,0.2)"
                          : "rgba(90,82,48,0.2)",
                      color: step.stage === "reflector" ? "#d4644a" : "#d4c34a",
                      border: `1px solid ${step.stage === "reflector" ? "#8a4430" : "#3a3a28"}`,
                    }}
                  >
                    {step.letter}
                  </span>
                  {i < lastPath.length - 1 && (
                    <span style={{ color: "#3a3a28", fontSize: 10 }}>
                      &rarr;
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Output tape */}
        <div style={{ borderTop: "1px solid #2a2a1e", paddingTop: 10 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 6,
            }}
          >
            <div style={{ fontSize: 9, color: "#5a5230", letterSpacing: 2 }}>
              OUTPUT
            </div>
            <button
              onClick={handleReset}
              style={{
                background: "rgba(140,50,50,0.2)",
                border: "1px solid #5a2a2a",
                borderRadius: 4,
                color: "#c07070",
                fontSize: 9,
                padding: "3px 10px",
                cursor: "pointer",
                fontFamily: "'IBM Plex Mono', monospace",
                letterSpacing: 1,
              }}
            >
              RESET
            </button>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontSize: 8,
                  color: "#4a4a30",
                  marginBottom: 3,
                  letterSpacing: 1,
                }}
              >
                PLAINTEXT
              </div>
              <div
                ref={outputRef}
                style={{
                  minHeight: 36,
                  maxHeight: 60,
                  overflowY: "auto",
                  background: "#14140e",
                  border: "1px solid #2a2a1e",
                  borderRadius: 4,
                  padding: "6px 8px",
                  fontSize: 12,
                  color: "#8a8a60",
                  fontFamily: "'IBM Plex Mono', monospace",
                  letterSpacing: 2,
                  wordBreak: "break-all",
                }}
              >
                {formatText(inputText) || (
                  <span style={{ opacity: 0.3 }}>type or click...</span>
                )}
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontSize: 8,
                  color: "#4a4a30",
                  marginBottom: 3,
                  letterSpacing: 1,
                }}
              >
                CIPHERTEXT
              </div>
              <div
                style={{
                  minHeight: 36,
                  maxHeight: 60,
                  overflowY: "auto",
                  background: "#14140e",
                  border: "1px solid #2a2a1e",
                  borderRadius: 4,
                  padding: "6px 8px",
                  fontSize: 12,
                  color: "#d4c34a",
                  fontFamily: "'IBM Plex Mono', monospace",
                  letterSpacing: 2,
                  wordBreak: "break-all",
                  textShadow: "0 0 4px rgba(212,195,74,0.2)",
                }}
              >
                {formatText(outputText) || (
                  <span style={{ opacity: 0.3 }}>...</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div
        style={{
          marginTop: 14,
          maxWidth: 420,
          width: "100%",
          textAlign: "center",
          fontSize: 10,
          color: "#4a4a30",
          lineHeight: 1.6,
        }}
      >
        Type on your keyboard or click the keys. Set rotor positions and
        plugboard pairs to change encryption.
        <br />
        To decrypt, reset to the same rotor positions and plugboard, then type
        the ciphertext.
      </div>
    </div>
  );
}
