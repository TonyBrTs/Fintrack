import React from "react";
import { StyleSheet, View } from "react-native";
import { DatePickerField } from "@/components/fintrack/DatePickerField";

interface DateRangeSelectorProps {
  from: string;
  to: string;
  onChangeFrom: (next: string) => void;
  onChangeTo: (next: string) => void;
}

/**
 * Shared paired DESDE / HASTA compact date range picker that automatically keeps
 * `from <= to` across TransactionsScreen and Reports.
 */
export function DateRangeSelector({
  from,
  to,
  onChangeFrom,
  onChangeTo,
}: DateRangeSelectorProps) {
  return (
    <View style={styles.row}>
      <DatePickerField
        compact
        label="DESDE"
        value={from}
        onChange={(next) => {
          onChangeFrom(next);
          if (next > to) onChangeTo(next);
        }}
      />
      <DatePickerField
        compact
        label="HASTA"
        value={to}
        onChange={(next) => {
          onChangeTo(next);
          if (next < from) onChangeFrom(next);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10,
  },
});
