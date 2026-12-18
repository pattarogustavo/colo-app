import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import { WHO_CURVES, type GrowthMetric, type Sex } from '../content/baby';

/**
 * Curva de crescimento 0–12 meses desenhada com Views (sem dependência
 * nativa de SVG, como os gráficos do Valura). Faixa P3–P97 da OMS ao fundo,
 * mediana tracejada e as medidas do bebê por cima.
 */
interface Point { ageMonths: number; value: number }

const HEIGHT = 220;
const PAD_LEFT = 32;
const PAD_BOTTOM = 22;

function Segment({ x1, y1, x2, y2, color, thickness }: { x1: number; y1: number; x2: number; y2: number; color: string; thickness: number }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  return (
    <View
      style={{
        position: 'absolute', left: (x1 + x2) / 2 - dist / 2, top: (y1 + y2) / 2 - thickness / 2,
        width: dist, height: thickness, backgroundColor: color, borderRadius: thickness / 2,
        transform: [{ rotate: `${angle}deg` }],
      }}
    />
  );
}

export function GrowthChart({ metric, sex, points, unit }: { metric: GrowthMetric; sex: Sex; points: Point[]; unit: string }) {
  const [width, setWidth] = useState(0);
  const curve = WHO_CURVES[metric][sex];
  const all = [...curve.p3, ...curve.p97, ...points.map((p) => p.value)];
  const min = Math.floor(Math.min(...all) * 0.95);
  const max = Math.ceil(Math.max(...all) * 1.02);

  const plotW = Math.max(0, width - PAD_LEFT - 8);
  const plotH = HEIGHT - PAD_BOTTOM - 8;
  const x = (m: number) => PAD_LEFT + (Math.min(12, Math.max(0, m)) / 12) * plotW;
  const y = (v: number) => 8 + plotH - ((v - min) / (max - min)) * plotH;

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const months = Array.from({ length: 13 }, (_, i) => i);
  const ticks = [min, (min + max) / 2, max];

  return (
    <View style={{ height: HEIGHT }} onLayout={onLayout}>
      {width > 0 && (
        <>
          {ticks.map((t) => (
            <View key={t} style={[st.gridLine, { top: y(t), left: PAD_LEFT, width: plotW }]}>
              <Text style={[st.tick, { left: -PAD_LEFT, top: -7 }]}>{Math.round(t)}</Text>
            </View>
          ))}
          {/* faixa P3–P97: barras verticais finas preenchendo a área */}
          {Array.from({ length: 60 }, (_, i) => {
            const m = (i / 59) * 12;
            const lo = interp(curve.p3, m);
            const hi = interp(curve.p97, m);
            return (
              <View
                key={i}
                style={{ position: 'absolute', left: x(m) - plotW / 118, width: plotW / 59 + 1, top: y(hi), height: y(lo) - y(hi), backgroundColor: 'rgba(127,168,154,0.18)' }}
              />
            );
          })}
          {months.slice(0, -1).map((m) => (
            <React.Fragment key={m}>
              <Segment x1={x(m)} y1={y(curve.p3[m])} x2={x(m + 1)} y2={y(curve.p3[m + 1])} color="rgba(127,168,154,0.6)" thickness={1} />
              <Segment x1={x(m)} y1={y(curve.p97[m])} x2={x(m + 1)} y2={y(curve.p97[m + 1])} color="rgba(127,168,154,0.6)" thickness={1} />
              <Segment x1={x(m)} y1={y(curve.p50[m])} x2={x(m + 1)} y2={y(curve.p50[m + 1])} color={theme.accent} thickness={1.5} />
            </React.Fragment>
          ))}
          {points.slice(0, -1).map((p, i) => (
            <Segment key={`s${i}`} x1={x(p.ageMonths)} y1={y(p.value)} x2={x(points[i + 1].ageMonths)} y2={y(points[i + 1].value)} color={theme.primary} thickness={2.5} />
          ))}
          {points.map((p, i) => (
            <View key={`p${i}`} style={[st.dot, { left: x(p.ageMonths) - 5, top: y(p.value) - 5 }]} />
          ))}
          {months.filter((m) => m % 2 === 0).map((m) => (
            <Text key={`m${m}`} style={[st.tick, { left: x(m) - 10, top: HEIGHT - PAD_BOTTOM + 4, width: 20, textAlign: 'center' }]}>{m}</Text>
          ))}
          <Text style={[st.tick, { right: 0, top: 0 }]}>{unit}</Text>
        </>
      )}
    </View>
  );
}

function interp(values: number[], m: number): number {
  const i = Math.min(11, Math.floor(m));
  return values[i] + (values[i + 1] - values[i]) * (m - i);
}

const st = StyleSheet.create({
  gridLine: { position: 'absolute', height: 1, backgroundColor: theme.border },
  tick: { position: 'absolute', fontSize: 10, color: theme.textTer },
  dot: { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: theme.primary, borderWidth: 2, borderColor: theme.white },
});
