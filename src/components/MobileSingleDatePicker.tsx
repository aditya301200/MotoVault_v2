// src/components/MobileSingleDatePicker.tsx
import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
} from 'lucide-react-native';
import { getTodayISTISO } from '../utils/calculations';

const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toLocalISO(year: number, monthZeroIndexed: number, day: number): string {
  return `${year}-${String(monthZeroIndexed + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatPrettyDate(isoStr?: string | null): string {
  if (!isoStr) return 'Select date';
  const [y, m, d] = isoStr.split('-').map(Number);
  if (!y || !m || !d) return isoStr;
  return `${String(d).padStart(2, '0')} ${MONTHS_SHORT[m - 1]} ${y}`;
}

interface MobileSingleDatePickerProps {
  value?: string | null;
  onChange: (isoDate: string) => void;
  placeholder?: string;
  logDateSet?: Set<string>;
}

export default function MobileSingleDatePicker({
  value,
  onChange,
  placeholder = 'Select date',
  logDateSet,
}: MobileSingleDatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pickerMode, setPickerMode] = useState<'days' | 'months' | 'years'>('days');

  const fallbackIso = value || getTodayISTISO();
  const [viewYear, setViewYear] = useState(() => Number(fallbackIso.split('-')[0]) || 2026);
  const [viewMonth, setViewMonth] = useState(
    () => (Number(fallbackIso.split('-')[1]) || 1) - 1
  );

  const startDecadeYear = Math.floor(viewYear / 12) * 12;
  const yearGrid = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => startDecadeYear + idx),
    [startDecadeYear]
  );

  const handleOpen = () => {
    const refIso = value || getTodayISTISO();
    const [y, m] = refIso.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
    setPickerMode('days');
    setIsOpen(true);
  };

  const handlePrev = () => {
    if (pickerMode === 'years') setViewYear((y) => y - 12);
    else if (pickerMode === 'months') setViewYear((y) => y - 1);
    else if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else setViewMonth((m) => m - 1);
  };

  const handleNext = () => {
    if (pickerMode === 'years') setViewYear((y) => y + 12);
    else if (pickerMode === 'months') setViewYear((y) => y + 1);
    else if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else setViewMonth((m) => m + 1);
  };

  const handleSelectDay = (isoStr: string) => {
    onChange(isoStr);
    setIsOpen(false);
  };

  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; iso: string } | null> = [];

    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toLocalISO(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  return (
    <>
      <TouchableOpacity
        className={`flex-row items-center gap-2 bg-vaultBg border rounded-xl px-[11px] py-[9px] ${
          isOpen ? 'border-vaultAmber' : 'border-vaultBorder'
        }`}
        onPress={handleOpen}
        activeOpacity={0.8}
      >
        <Calendar color="#fbbf24" size={15} />
        <Text
          className={`text-xs flex-1 ${
            value ? 'text-white font-bold' : 'text-slate-400 font-medium'
          }`}
          numberOfLines={1}
        >
          {value ? formatPrettyDate(value) : placeholder}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <View className="flex-1 bg-vaultBg/85 justify-center items-center p-[18px]">
          <View className="w-full max-w-[340px] bg-vaultSurface border border-slate-700 rounded-[22px] p-4">
            <View className="flex-row items-center justify-between mb-3">
              <TouchableOpacity
                className="w-8 h-8 rounded-[9px] bg-slate-800 justify-center items-center"
                onPress={handlePrev}
              >
                <ChevronLeft color="#cbd5e1" size={16} />
              </TouchableOpacity>

              {pickerMode === 'days' && (
                <View className="flex-row gap-1.5">
                  <TouchableOpacity
                    className="flex-row items-center gap-1 bg-slate-800 border border-slate-700 rounded-[9px] px-[9px] py-[5px]"
                    onPress={() => setPickerMode('months')}
                  >
                    <Text className="text-white text-xs font-bold">
                      {MONTHS_FULL[viewMonth]}
                    </Text>
                    <ChevronDown color="#fbbf24" size={12} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="flex-row items-center gap-1 bg-slate-800 border border-slate-700 rounded-[9px] px-[9px] py-[5px]"
                    onPress={() => setPickerMode('years')}
                  >
                    <Text className="text-amber-400 text-xs font-bold">
                      {viewYear}
                    </Text>
                    <ChevronDown color="#fbbf24" size={12} />
                  </TouchableOpacity>
                </View>
              )}

              {pickerMode === 'months' && (
                <TouchableOpacity
                  className="flex-row items-center gap-1 bg-slate-800 border border-slate-700 rounded-[9px] px-[9px] py-[5px]"
                  onPress={() => setPickerMode('years')}
                >
                  <Text className="text-amber-400 text-xs font-bold">
                    {viewYear}
                  </Text>
                  <ChevronDown color="#fbbf24" size={12} />
                </TouchableOpacity>
              )}

              {pickerMode === 'years' && (
                <Text className="text-amber-400 text-xs font-bold">
                  {startDecadeYear} – {startDecadeYear + 11}
                </Text>
              )}

              <TouchableOpacity
                className="w-8 h-8 rounded-[9px] bg-slate-800 justify-center items-center"
                onPress={handleNext}
              >
                <ChevronRight color="#cbd5e1" size={16} />
              </TouchableOpacity>
            </View>

            {pickerMode === 'years' && (
              <View className="flex-row flex-wrap gap-2 my-1">
                {yearGrid.map((yr) => {
                  const active = yr === viewYear;
                  return (
                    <TouchableOpacity
                      key={yr}
                      className={`w-[31%] py-[11px] rounded-xl border items-center ${
                        active
                          ? 'bg-vaultAmber border-vaultAmber'
                          : 'bg-vaultBg border-vaultBorder'
                      }`}
                      onPress={() => {
                        setViewYear(yr);
                        setPickerMode('months');
                      }}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          active ? 'text-vaultBg font-black' : 'text-slate-200'
                        }`}
                      >
                        {yr}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {pickerMode === 'months' && (
              <View className="flex-row flex-wrap gap-2 my-1">
                {MONTHS_SHORT.map((mName, idx) => {
                  const active = idx === viewMonth;
                  return (
                    <TouchableOpacity
                      key={mName}
                      className={`w-[31%] py-[11px] rounded-xl border items-center ${
                        active
                          ? 'bg-vaultAmber border-vaultAmber'
                          : 'bg-vaultBg border-vaultBorder'
                      }`}
                      onPress={() => {
                        setViewMonth(idx);
                        setPickerMode('days');
                      }}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          active ? 'text-vaultBg font-black' : 'text-slate-200'
                        }`}
                      >
                        {mName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {pickerMode === 'days' && (
              <>
                <View className="flex-row mb-1.5">
                  {WEEKDAYS.map((w) => (
                    <Text
                      key={w}
                      className="text-center text-slate-400 text-[10px] font-bold"
                      style={styles.seventhCol}
                    >
                      {w}
                    </Text>
                  ))}
                </View>

                <View className="flex-row flex-wrap gap-y-1">
                  {calendarDays.map((cell, idx) => {
                    if (!cell) {
                      return (
                        <View
                          key={`empty-${idx}`}
                          className="h-9 rounded-[11px] justify-center items-center relative"
                          style={styles.seventhCol}
                        />
                      );
                    }
                    const selected = cell.iso === value;
                    const hasLog = Boolean(logDateSet?.has(cell.iso));

                    return (
                      <TouchableOpacity
                        key={cell.iso}
                        className={`h-9 rounded-[11px] justify-center items-center relative ${
                          selected ? 'bg-vaultAmber' : ''
                        }`}
                        style={styles.seventhCol}
                        onPress={() => handleSelectDay(cell.iso)}
                      >
                        <Text
                          className={`text-xs ${
                            selected
                              ? 'text-vaultBg font-black'
                              : 'text-slate-200 font-semibold'
                          }`}
                        >
                          {cell.day}
                        </Text>
                        {hasLog && !selected && (
                          <View className="w-1 h-1 rounded-full bg-emerald-400 absolute bottom-1" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <View className="flex-row justify-between items-center mt-3.5 pt-2.5 border-t border-vaultBorder">
              <TouchableOpacity onPress={() => handleSelectDay(getTodayISTISO())}>
                <Text className="text-amber-400 text-xs font-bold">Today</Text>
              </TouchableOpacity>

              <View className="flex-row items-center gap-2">
                {pickerMode !== 'days' && (
                  <TouchableOpacity
                    className="flex-row items-center gap-1 bg-slate-800 px-2.5 py-[5px] rounded-[9px]"
                    onPress={() => setPickerMode('days')}
                  >
                    <Text className="text-amber-400 text-xs font-bold">
                      Back to Days
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  className="flex-row items-center gap-1 bg-slate-800 px-2.5 py-[5px] rounded-[9px]"
                  onPress={() => setIsOpen(false)}
                >
                  <X color="#cbd5e1" size={13} />
                  <Text className="text-slate-300 text-xs font-semibold">
                    Close
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  seventhCol: {
    width: '14.28%',
  },
});