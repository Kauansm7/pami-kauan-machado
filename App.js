// --kauan
import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from './src/components/Button';
import { currencies } from './src/constants/curriencies';
import { styles } from './App.styles';
import { getExchangeRate } from './src/services/currency';

const MIN_LOADING_MS = 600;

export default function App() {
  const [fromCode, setFromCode] = useState('USD');
  const [toCode, setToCode] = useState('BRL');
  const [amount, setAmount] = useState('100');
  const [rate, setRate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fromCurrency = currencies.find((currency) => currency.code === fromCode);
  const toCurrency = currencies.find((currency) => currency.code === toCode);
  const parsedAmount = amount.trim() === '' ? null : Number(amount.replace(',', '.'));
  const validAmount =
    parsedAmount !== null && Number.isFinite(parsedAmount) && parsedAmount >= 0;
  const result = rate !== null && validAmount ? parsedAmount * rate : null;

  async function handleConvert() {
    if (!validAmount || loading) {
      return;
    }

    const loadingStartedAt = Date.now();
    setLoading(true);
    setRate(null);
    setError('');

    try {
      const quote = await getExchangeRate(fromCode, toCode);
      setRate(quote.rate);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível consultar a cotação. Tente novamente.',
      );
    } finally {
      const remainingLoadingTime =
        MIN_LOADING_MS - (Date.now() - loadingStartedAt);
      if (remainingLoadingTime > 0) {
        await new Promise((resolve) => setTimeout(resolve, remainingLoadingTime));
      }
      setLoading(false);
    }
  }

  function updateAmount(value) {
    setAmount(value);
    setRate(null);
    setError('');
  }

  function updateCurrency(setCurrency, code) {
    setCurrency(code);
    setRate(null);
    setError('');
  }

  function formatValue(value) {
    return `${toCurrency.symbol} ${value.toFixed(2)}`;
  }

  function renderCurrencyChips(selectedCode, onSelect, selectedStyle) {
    return (
      <View style={styles.currencyList}>
        {currencies.map((currency) => {
          const selected = currency.code === selectedCode;

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={currency.code}
              onPress={() => updateCurrency(onSelect, currency.code)}
              disabled={loading}
              style={[
                styles.currencyChip,
                selected && selectedStyle,
              ]}
            >
              <Text
                style={[
                  styles.currencyChipText,
                  selected && styles.selectedCurrencyText,
                ]}
              >
                {currency.code}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  function swapCurrencies() {
    setFromCode(toCode);
    setToCode(fromCode);
    setRate(null);
    setError('');
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="light" />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>Conversor de Câmbio</Text>
          <Text style={styles.subtitle}>
            Compare o valor entre duas moedas
          </Text>
        </View>

        <View style={styles.converterCard}>
          <Text style={styles.label}>Moeda de origem:</Text>
          {renderCurrencyChips(
            fromCode,
            setFromCode,
            styles.selectedSourceChip,
          )}

          <Text style={[styles.label, styles.amountLabel]}>Quantia:</Text>
          <TextInput
            accessibilityLabel={`Valor em ${fromCurrency.name}`}
            style={styles.amountInput}
            value={amount}
            onChangeText={updateAmount}
            editable={!loading}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor="#94a3b8"
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Trocar moedas"
            style={styles.swapButton}
            onPress={swapCurrencies}
            disabled={loading}
          >
            <Text style={styles.swapButtonText}>↑↓</Text>
          </Pressable>

          <Text style={styles.label}>Moeda de destino:</Text>
          {renderCurrencyChips(
            toCode,
            setToCode,
            styles.selectedTargetChip,
          )}
        </View>

        {!validAmount && amount.trim() !== '' && (
          <Text style={styles.errorText}>
            Informe uma quantia válida (zero ou maior).
          </Text>
        )}

        <Button
          title="Calcular"
          loading={loading}
          onPress={handleConvert}
          disabled={!validAmount}
        />

        {!loading && (rate !== null || error !== '') && (
          <View style={styles.resultCard}>
            <Text style={styles.resultLabel}>Valor convertido:</Text>
            <Text style={styles.resultAmount}>
              {result === null ? '--' : formatValue(result)}
            </Text>
            {rate !== null && (
              <Text style={styles.rateText}>
                Cotação: 1 {fromCode} = {rate.toFixed(4)} {toCode}
              </Text>
            )}
            {error !== '' && <Text style={styles.errorText}>{error}</Text>}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
