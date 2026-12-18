import React from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps,
  View, ViewStyle, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Screen({
  title, subtitle, children, right, scroll = true, onRefresh, refreshing = false, edges,
}: {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  right?: React.ReactNode;
  scroll?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  edges?: ('top' | 'bottom')[];
}) {
  const header = title ? (
    <View style={s.header}>
      <View style={{ flex: 1 }}>
        <Text style={s.title}>{title}</Text>
        {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  ) : null;
  return (
    <SafeAreaView style={s.safe} edges={edges ?? ['top']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} /> : undefined}
        >
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[s.content, { flex: 1 }]}>
          {header}
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { opacity: 0.8 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, style]}>{children}</View>;
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={s.sectionRow}>
      <Text style={s.section}>{children}</Text>
      {right}
    </View>
  );
}

export function Button({
  title, onPress, variant = 'primary', loading, disabled, icon, style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: ViewStyle;
}) {
  const bg = variant === 'primary' ? theme.primary : variant === 'secondary' ? theme.primarySoft : variant === 'danger' ? theme.dangerSoft : 'transparent';
  const fg = variant === 'primary' ? theme.white : variant === 'danger' ? theme.danger : theme.primaryDark;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [s.button, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <Text style={[s.buttonText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Field({ label, error, style, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={theme.textTer} {...props} style={[s.input, error ? { borderColor: theme.danger } : null, style]} />
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

/** Data digitada como DD/MM/AAAA; devolve ISO (AAAA-MM-DD) ou null. */
export function parseBrDate(text: string): string | null {
  const m = text.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  const date = new Date(Number(y), Number(mo) - 1, Number(d));
  if (date.getDate() !== Number(d) || date.getMonth() !== Number(mo) - 1) return null;
  return `${y}-${mo}-${d}`;
}

export function isoToBr(iso: string | null | undefined): string {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function maskBrDate(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function DateField({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Field
      label={label}
      value={value}
      onChangeText={(t) => onChange(maskBrDate(t))}
      placeholder="DD/MM/AAAA"
      keyboardType="number-pad"
      maxLength={10}
      error={error}
    />
  );
}

export function Chips<T extends string>({
  options, value, onChange, scroll = false,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; scroll?: boolean }) {
  const items = options.map((o) => {
    const active = o.value === value;
    return (
      <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.chip, active && s.chipActive]}>
        <Text style={[s.chipText, active && s.chipTextActive]}>{o.label}</Text>
      </Pressable>
    );
  });
  if (scroll) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
        {items}
      </ScrollView>
    );
  }
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>{items}</View>;
}

export function CheckRow({
  checked, onToggle, title, subtitle, badge, disabled,
}: { checked: boolean; onToggle?: () => void; title: string; subtitle?: string; badge?: string; disabled?: boolean }) {
  return (
    <Pressable onPress={onToggle} disabled={disabled || !onToggle} style={s.checkRow}>
      <Ionicons
        name={checked ? 'checkmark-circle' : 'ellipse-outline'}
        size={26}
        color={checked ? theme.good : theme.textTer}
        style={{ marginTop: 1 }}
      />
      <View style={{ flex: 1 }}>
        <Text style={[s.rowTitle, checked && { color: theme.textSec }]}>{title}</Text>
        {subtitle ? <Text style={s.rowSub}>{subtitle}</Text> : null}
      </View>
      {badge ? <Text style={s.badge}>{badge}</Text> : null}
    </Pressable>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <View style={s.empty}>
      <Ionicons name={icon} size={40} color={theme.primary} />
      <Text style={s.emptyTitle}>{title}</Text>
      {text ? <Text style={s.emptyText}>{text}</Text> : null}
      {action ? <View style={{ marginTop: 16, alignSelf: 'stretch' }}>{action}</View> : null}
    </View>
  );
}

export function Notice({ text, tone = 'info' }: { text: string; tone?: 'info' | 'warn' }) {
  return (
    <View style={[s.notice, tone === 'warn' && { backgroundColor: theme.dangerSoft }]}>
      <Ionicons name={tone === 'warn' ? 'alert-circle' : 'information-circle'} size={18} color={tone === 'warn' ? theme.danger : theme.primaryDark} />
      <Text style={s.noticeText}>{text}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <ActivityIndicator color={theme.primary} size="large" />
    </View>
  );
}

export function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <View style={s.modalHeader}>
      <Text style={s.modalTitle}>{title}</Text>
      <Pressable onPress={onClose} hitSlop={12}>
        <Ionicons name="close" size={26} color={theme.text} />
      </Pressable>
    </View>
  );
}

export const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  content: { padding: 20, paddingBottom: 48 },
  header: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20, gap: 12 },
  title: { fontSize: 28, fontWeight: '700', color: theme.text },
  subtitle: { fontSize: 15, color: theme.textSec, marginTop: 4 },
  card: {
    backgroundColor: theme.surface, borderRadius: theme.radius, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: theme.border,
  },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 10 },
  section: { fontSize: 13, fontWeight: '700', color: theme.textSec, textTransform: 'uppercase', letterSpacing: 0.6 },
  button: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '600', color: theme.textSec, marginBottom: 6 },
  input: {
    backgroundColor: theme.inputBg, borderWidth: 1, borderColor: theme.border, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: theme.text,
  },
  error: { color: theme.danger, fontSize: 12, marginTop: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { fontSize: 14, color: theme.text, fontWeight: '500' },
  chipTextActive: { color: theme.white },
  checkRow: { flexDirection: 'row', gap: 12, paddingVertical: 10, alignItems: 'flex-start' },
  rowTitle: { fontSize: 16, color: theme.text, fontWeight: '500' },
  rowSub: { fontSize: 13, color: theme.textSec, marginTop: 2 },
  badge: { fontSize: 11, fontWeight: '700', color: theme.primaryDark, backgroundColor: theme.primarySoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  empty: { alignItems: 'center', padding: 32 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: theme.text, marginTop: 12, textAlign: 'center' },
  emptyText: { fontSize: 14, color: theme.textSec, marginTop: 6, textAlign: 'center' },
  notice: { flexDirection: 'row', gap: 8, backgroundColor: theme.primarySoft, padding: 12, borderRadius: 12, marginBottom: 12 },
  noticeText: { flex: 1, fontSize: 13, color: theme.text, lineHeight: 18 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '700', color: theme.text },
});
