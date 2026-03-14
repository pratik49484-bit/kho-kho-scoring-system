// ─── src/screens/CreateMatchScreen.tsx ───────────────────────────────────────
// Page 2 — Match form: Team Names, Age Group, Timing, Gender, Venue.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import {
  View, Text, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../types/navigation.types';
import { useCreateMatch } from '../hooks/useCreateMatch';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppInput } from '../components/AppInput';
import { AppButton } from '../components/AppButton';
import { ChipSelector } from '../components/ChipSelector';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Nav = NativeStackNavigationProp<RootStackParamList, 'CreateMatch'>;
type Route = RouteProp<RootStackParamList, 'CreateMatch'>;

// Options — defined here (constants), not in hooks
const AGE_GROUPS = ['U14', 'U17', 'U19'];
const TIMINGS = ['3min', '7min', '9min'];
const GENDERS = ['Male', 'Female', 'Mixed'];

// ── Card wrapper ──────────────────────────────────────────────────────────────
const FormCard: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <View className="mb-4 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
    {children}
  </View>
);

// ── CreateMatchScreen ─────────────────────────────────────────────────────────
const CreateMatchScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const matchId = params?.matchId;
  const editMode = params?.editMode;
  const insets = useSafeAreaInsets();

  const { form, errors, loading, saving, updateField, submitForm } =
    useCreateMatch(matchId) as any;

  const handleSubmit = async () => {
    const result = await submitForm();
    if (!result) return;
    if (editMode) navigation.navigate('Confirmation', { matchId });
    else navigation.navigate('Toss', { matchId });
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-slate-50"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

      <ScreenHeader
        title="Create Match"
        subtitle="Step 1 of 5"
        onBack={() => navigation.goBack()}
        currentStep={1}
      />

      <ScrollView
        className="flex-1 px-5 pt-5"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>

        {/* ── Teams ──────────────────────────────────────────────────── */}
        <FormCard>
          <Text className="mb-3 text-[10px] font-bold uppercase tracking-[1.5px] text-sky-600">
            ⚔️ Teams
          </Text>

          <AppInput
            label="Team A Name"
            value={form.teamA}
            onChangeText={(v) => updateField('teamA', v)}
            placeholder="e.g. Lions FC"
            error={errors.teamA}
          />

          {/* VS divider */}
          <View className="my-3 flex-row items-center gap-3">
            <View className="h-px flex-1 bg-sky-100" />
            <View className="rounded-lg bg-sky-500 px-3 py-1">
              <Text className="text-xs font-black text-white">VS</Text>
            </View>
            <View className="h-px flex-1 bg-sky-100" />
          </View>

          <AppInput
            label="Team B Name"
            value={form.teamB}
            onChangeText={(v) => updateField('teamB', v)}
            placeholder="e.g. Tigers XI"
            error={errors.teamB}
          />
        </FormCard>

        {/* ── Age Group ──────────────────────────────────────────────── */}
        <FormCard>
          <ChipSelector
            label="🎂 Age Group"
            options={AGE_GROUPS}
            selected={form.ageGroup}
            onSelect={(v) => updateField('ageGroup', v)}
            error={errors.ageGroup}
          />
        </FormCard>

        {/* ── Match Timing ───────────────────────────────────────────── */}
        <FormCard>
          <ChipSelector
            label="⏱ Match Timing"
            options={TIMINGS}
            selected={form.matchTiming}
            onSelect={(v) => updateField('matchTiming', v)}
            error={errors.matchTiming}
          />
        </FormCard>

        {/* ── Gender ─────────────────────────────────────────────────── */}
        <FormCard>
          <ChipSelector
            label="👥 Gender Category"
            options={GENDERS}
            selected={form.gender}
            onSelect={(v) => updateField('gender', v)}
            error={errors.gender}
          />
        </FormCard>

        {/* ── Venue ──────────────────────────────────────────────────── */}
        <FormCard>
          <AppInput
            label="📍 Venue / Ground Name"
            value={form.venue}
            onChangeText={(v) => updateField('venue', v)}
            placeholder="e.g. Shivaji Stadium, Pune"
            error={errors.venue}
          />
        </FormCard>

        {/* ── Actions ────────────────────────────────────────────────── */}
        <View className="gap-3">
          <AppButton
            title={editMode ? 'Save & Back to Review  →' : 'Continue to Toss  →'}
            onPress={handleSubmit}
            loading={saving}
          />
          <AppButton
            title="← Back"
            onPress={() => navigation.goBack()}
            variant="outline"
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CreateMatchScreen;
