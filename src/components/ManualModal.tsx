import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme, type Colors } from '../theme';

const SECTIONS: { emoji: string; title: string; lines: string[] }[] = [
  {
    emoji: '🎯',
    title: 'Para que serve',
    lines: [
      'O Organiza junta duas coisas: suas metas do dia e seus gastos. Nada aqui se conecta ao banco: você lança tudo, e o app organiza e mostra o resumo.',
      'Seus dados ficam salvos na sua conta. Se trocar de celular ou reinstalar, é só entrar com o mesmo e-mail e senha.',
    ],
  },
  {
    emoji: '📅',
    title: 'Tarefas',
    lines: [
      'Toque num dia do calendário para adicionar metas. O horário é opcional. Toque no quadradinho para marcar como feita.',
      'Os dias passados ficam coloridos do vermelho (0% das metas) ao verde (100%).',
      'Temporizador: se você preencher os minutos, a meta só conclui depois de rodar o tempo. Pode fechar o app, o tempo continua contando.',
      'Repetir todo dia: cria uma meta que aparece automaticamente nos próximos dias.',
      'Segure uma meta para copiar para outro dia, mover ou apagar. Numa meta que se repete, a opção é parar de repetir.',
    ],
  },
  {
    emoji: '🔥',
    title: 'Pontos e conquistas',
    lines: [
      '+10 pontos por meta, +5 se ela tiver temporizador e +20 quando você cumpre 100% do dia.',
      'Dias perfeitos seguidos formam a sua sequência. Subir de nível e desbloquear conquistas é a recompensa por manter o ritmo.',
    ],
  },
  {
    emoji: '💸',
    title: 'Gastos',
    lines: [
      'Toque num dia para lançar um gasto: valor, categoria, onde foi e se foi Pix/Débito ou Crédito. Segure um gasto para copiar para outro dia, mover ou apagar.',
      'Cartões: cadastre o dia de fechamento e o de vencimento. Compras no dia do fechamento entram na fatura seguinte.',
      'No crédito você pode parcelar. O app divide o valor e coloca cada parcela na fatura certa.',
      'Depois que a fatura fecha, marque como paga quando pagar. Os avisos do topo lembram os vencimentos.',
      'Resumo do mês: Pix/Débito conta no dia da compra, e Crédito conta no mês em que a fatura vence. O calendário mostra a data da compra.',
    ],
  },
  {
    emoji: '👁️',
    title: 'Esconder valores',
    lines: ['O olhinho no topo da tela de Gastos esconde todos os valores, para você mostrar o app para alguém. Toque de novo para mostrar.'],
  },
  {
    emoji: '🎨',
    title: 'Perfil e tema',
    lines: [
      'Em Perfil você escolhe o nome e um emoji como avatar. Ele pode ser o seu humor do dia.',
      'No menu lateral você também troca entre tema escuro e claro.',
    ],
  },
  {
    emoji: '💡',
    title: 'Dicas',
    lines: ['Puxe a tela para baixo para atualizar. Deslize o calendário para trocar de mês.'],
  },
];

export default function ManualModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.headRow}>
            <Text style={styles.title}>Como usar</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.x}>✕</Text>
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            {SECTIONS.map((s) => (
              <View key={s.title} style={styles.section}>
                <Text style={styles.sectionTitle}>
                  {s.emoji}  {s.title}
                </Text>
                {s.lines.map((l, i) => (
                  <Text key={i} style={styles.line}>
                    {l}
                  </Text>
                ))}
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '88%' },
    headRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    title: { color: colors.text, fontSize: 20, fontWeight: '800' },
    x: { color: colors.muted, fontSize: 22 },
    section: { marginBottom: 18 },
    sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '800', marginBottom: 6 },
    line: { color: colors.muted, fontSize: 14, lineHeight: 20, marginBottom: 6 },
  });
