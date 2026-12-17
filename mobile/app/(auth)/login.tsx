import { Link } from 'expo-router';
import { useState } from 'react';

import { useSignIn } from '@/api/hooks';
import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signIn = useSignIn();
  const canSubmit = email.trim() !== '' && password !== '';

  const submit = () => {
    if (canSubmit) signIn.mutate({ email: email.trim(), password });
  };

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="Sign in to clock in, take breaks and see your shifts."
      footer={
        <Text tone="secondary">
          New here?{' '}
          <Link href="/register">
            <Text variant="label" tone="primary">
              Create an account
            </Text>
          </Link>
        </Text>
      }
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        placeholder="you@company.com"
      />
      <TextField
        label="Password"
        password
        value={password}
        onChangeText={setPassword}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
        accessory={
          <Link href="/forgot">
            <Text variant="label" tone="primary">
              Forgot password?
            </Text>
          </Link>
        }
      />
      {signIn.error && <Notice tone="danger" message={signIn.error.message} />}
      <Button label="Sign in" onPress={submit} loading={signIn.isPending} disabled={!canSubmit} />
    </AuthScreen>
  );
}
