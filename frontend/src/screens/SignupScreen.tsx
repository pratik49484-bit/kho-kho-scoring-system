import React, { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation.types';
import { AppInput } from '../components/AppInput';
import { AppButton } from '../components/AppButton';
import { signupUmpire } from '../services/api';
import { API_BASE_URL } from '../config/api';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Signup'>;

const SignupScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSignup = async () => {
    setLoading(true);
    setError('');
    try {
      await signupUmpire({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (e: any) {
      setError(e?.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-slate-50"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View className="flex-1 justify-center px-6">
        <View className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <Text className="text-[10px] font-bold uppercase tracking-[2px] text-sky-500">
            Umpire Access
          </Text>
          <Text className="mt-1 text-2xl font-black text-slate-900">Signup</Text>
          <Text className="mb-4 mt-1 text-sm text-slate-400">
            Create your umpire account to own your matches.
          </Text>

          <AppInput
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="Your name"
          />
          <AppInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="you@example.com"
          />
          <AppInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            placeholder="******"
          />

          {error ? <Text className="mb-3 mt-2 text-sm text-red-600">{error}</Text> : null}

          <AppButton title="Create Account" onPress={onSignup} loading={loading} />

          <TouchableOpacity onPress={() => navigation.navigate('Login')} className="mt-4">
            <Text className="text-center text-sm text-sky-600">
              Already have account? Login
            </Text>
          </TouchableOpacity>

          <Text className="mt-4 text-center text-[11px] text-slate-400">
            Server: {API_BASE_URL}
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default SignupScreen;
