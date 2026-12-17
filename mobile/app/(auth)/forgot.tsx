import { Link } from 'expo-router';
import { useState } from 'react';

import { useForgotPassword } from '@/api/hooks';
import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const forgot = useForgotPassword();
  const canSubmit = email.trim() !== '';

  const submit = () => {
    if (canSubmit) forgot.mutate(email.trim());
  };

  return (
    <AuthScreen
      title="Reset password"
      subtitle="Enter your work email and we will send you a link to choose a new password."
      footer={
        <Link href="/login" dismissTo>
          <Text variant="label" tone="primary">
            Back to sign in
          </Text>
        </Link>
      }
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        placeholder="you@company.com"
        onSubmitEditing={submit}
      />
      {forgot.error && <Notice tone="danger" message={forgot.error.message} />}
      {forgot.isSuccess && <Notice tone="success" title="Email sent" message={forgot.data.message} />}
      <Button label="Send reset link" onPress={submit} loading={forgot.isPending} disabled={!canSubmit} />
    </AuthScreen>
  );
}
