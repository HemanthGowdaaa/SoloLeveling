// import React, { useState, useRef, useEffect } from 'react';

// const PW_KEY = 'sls_v2_pw';

// function getStoredPassword() {
//   return localStorage.getItem(PW_KEY) || '1234';
// }

// export default function LockScreen({ onUnlock }) {
//   const [value, setValue]   = useState('');
//   const [error, setError]   = useState('');
//   const [tries, setTries]   = useState(0);
//   const [shaking, setShaking] = useState(false);
//   const inputRef = useRef(null);

//   useEffect(() => {
//     inputRef.current?.focus();
//   }, []);

//   // const attempt = () => {
//   //   if (value === getStoredPassword()) {
//   //     onUnlock();
//   //   } else {
//   //     const newTries = tries + 1;
//   //     setTries(newTries);
//   //     setError(newTries >= 3 ? `ACCESS DENIED [${newTries} ATTEMPTS]` : 'INVALID CODE — TRY AGAIN');
//   //     setValue('');
//   //     // Shake animation
//   //     setShaking(true);
//   //     setTimeout(() => setShaking(false), 400);
//   //   }
//   // };
//   const attempt = () => {
//   const entered = value.trim();

//   if (onUnlock(entered)) {
//     // success handled by AuthContext
//   } else {
//     const newTries = tries + 1;
//     setTries(newTries);
//     setError(newTries >= 3 
//       ? `ACCESS DENIED [${newTries} ATTEMPTS]` 
//       : 'INVALID CODE — TRY AGAIN'
//     );
//     setValue('');
//     setShaking(true);
//     setTimeout(() => setShaking(false), 400);
//   }
// };


//   const handleKeyDown = (e) => {
//     if (e.key === 'Enter') attempt();
//   };

//   return (
//     <div id="lock-screen">
//       <div className="lock-screen-bars"></div>
//       <div className="lock-glyph">🔐</div>
//       <div className="lock-title">SYSTEM ACCESS REQUIRED</div>
//       <div className="lock-sub">AUTHENTICATION PROTOCOL v2.0</div>
//       <div className="lock-form">
//         <input
//           ref={inputRef}
//           className="lock-input"
//           type="password"
//           placeholder="ENTER ACCESS CODE"
//           maxLength={20}
//           autoComplete="off"
//           value={value}
//           onChange={e => setValue(e.target.value)}
//           onKeyDown={handleKeyDown}
//           style={shaking ? { animation: 'none', transform: 'translateX(0)' } : {}}
//         />
//         <button className="lock-btn" onClick={attempt}>
//           ⬡ INITIALIZE SYSTEM
//         </button>
//         <div className="lock-error">{error}</div>
//         <div className="lock-hint">DEFAULT CODE: 1234 (change in Profile)</div>
//       </div>
//     </div>
//   );
// }

// // Export setter so Profile can update it
// export { PW_KEY };
import React, { useState, useRef, useEffect } from 'react';

const PW_KEY = 'sls_v2_pw';

function getStoredPassword() {
  return localStorage.getItem(PW_KEY) || '1234';
}

export default function LockScreen({ onUnlock }) {
  const [value, setValue]   = useState('');
  const [error, setError]   = useState('');
  const [tries, setTries]   = useState(0);
  const [shaking, setShaking] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // ✅ FIXED LOGIC (uses your local password + async safe)
  const attempt = async () => {
    const entered = value.trim();
    const stored = getStoredPassword();

    let success = false;

    // 🔥 First check local password (your 1234 logic)
    if (entered === stored) {
      success = true;
      if (onUnlock) {
        await onUnlock(entered); // optional context sync
      }
    } else if (onUnlock) {
      // 🔥 fallback to context (future backend)
      success = await onUnlock(entered);
    }

    if (!success) {
      const newTries = tries + 1;
      setTries(newTries);
      setError(newTries >= 3 
        ? `ACCESS DENIED [${newTries} ATTEMPTS]` 
        : 'INVALID CODE — TRY AGAIN'
      );
      setValue('');
      setShaking(true);
      setTimeout(() => setShaking(false), 400);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') attempt();
  };

  return (
    <div id="lock-screen">
      <div className="lock-screen-bars"></div>
      <div className="lock-glyph">🔐</div>
      <div className="lock-title">SYSTEM ACCESS REQUIRED</div>
      <div className="lock-sub">AUTHENTICATION PROTOCOL v2.0</div>
      <div className="lock-form">
        <input
          ref={inputRef}
          className="lock-input"
          type="password"
          placeholder="ENTER ACCESS CODE"
          maxLength={20}
          autoComplete="off"
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          style={shaking ? { animation: 'none', transform: 'translateX(0)' } : {}}
        />
        <button className="lock-btn" onClick={attempt}>
          ⬡ INITIALIZE SYSTEM
        </button>
        <div className="lock-error">{error}</div>
        <div className="lock-hint">DEFAULT CODE: 1234 (change in Profile)</div>
      </div>
    </div>
  );
}

// keep export
export { PW_KEY };