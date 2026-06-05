import React, { useCallback } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';

/**
 * GoogleLoginButton.js
 * ─────────────────────────────────────────────────────────
 * Renders the Google OAuth login button and handles the response.
 * Uses @react-oauth/google's GoogleLogin component.
 * ─────────────────────────────────────────────────────────
 */
export default function GoogleLoginButton() {
  const { googleLogin } = useAuth();
  const [isLoading, setIsLoading] = React.useState(false);

  const handleGoogleSuccess = useCallback(async (credentialResponse) => {
    try {
      setIsLoading(true);
      const googleToken = credentialResponse.credential;
      const success = await googleLogin(googleToken);
      if (!success) {
        console.error('Google login was rejected by backend');
      }
    } catch (err) {
      console.error('Google login error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [googleLogin]);

  const handleGoogleError = useCallback(() => {
    console.error('Google login failed');
  }, []);

  return (
    <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
      <GoogleLogin
        onSuccess={handleGoogleSuccess}
        onError={handleGoogleError}
        width={300}
      />
    </div>
  );
}
