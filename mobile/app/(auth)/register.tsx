import { Link } from 'expo-router';
import { useState } from 'react';

import { useRegister } from '@/api/hooks';
import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';

const MIN_PASSWORD_LENGTH = 8;

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const register = useRegister();
  const canSubmit = name.trim().length >= 2 && email.trim() !== '' && password.length >= MIN_PASSWORD_LENGTH;
  // A successful sign-up without a session means the account must be confirmed by email first.
  const needsConfirmation = register.isSuccess && register.data.session === null;

  const submit = () => {
    if (canSubmit) register.mutate({ name: name.trim(), email: email.trim(), password });
  };

  return (
    <AuthScreen
      title="Create account"
      subtitle="Track your hours, breaks and shifts from your phone."
      footer={
        <Text tone="secondary">
          Already have an account?{' '}
          <Link href="/login" dismissTo>
            <Text variant="label" tone="primary">
              Sign in
            </Text>
          </Link>
        </Text>
      }
    >
      <TextField
        label="Full name"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        placeholder="Omar Hassan"
      />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        placeholder="you@company.com"
      />
      <TextField
        label="Password"
        password
        value={password}
        onChangeText={setPassword}
        autoComplete="new-password"
        textContentType="newPassword"
        placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
        onSubmitEditing={submit}
      />
      {register.error && <Notice tone="danger" message={register.error.message} />}
      {needsConfirmation && (
        <Notice tone="success" title="Check your inbox" message="Confirm your email address, then sign in." />
      )}
      <Button label="Create account" onPress={submit} loading={register.isPending} disabled={!canSubmit} />
    </AuthScreen>
  );
}
