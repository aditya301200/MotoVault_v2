// src/components/MobileDateRangePicker.tsx
import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Check,
} from 'lucide-react-native';
import { formatPrettyDate } from './MobileSingleDatePicker';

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

interface MobileDateRangePickerProps {
  startDate: string;
  endDate: string;
  onChangeRange: (startIso: string, endIso: string) => void;
  minLogDate?: string;
  maxLogDate?: string;
  logDateSet?: Set<string>;
}

export default function MobileDateRangePicker({
  startDate,
  endDate,
  onChangeRange,
  minLogDate,
  maxLogDate,
  logDateSet,
}: MobileDateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectingField, setSelectingField] = useState<'start' | 'end'>('start');
  const [pickerMode, setPickerMode] = useState<'days' | 'months' | 'years'>('days');

  const initialRef = endDate || startDate || new Date().toISOString().split('T')[0];
  const [viewYear, setViewYear] = useState(() => Number(initialRef.split('-')[0]) || 2026);
  const [viewMonth, setViewMonth] = useState(
    () => (Number(initialRef.split('-')[1]) || 1) - 1
  );

  const startDecadeYear = Math.floor(viewYear / 12) * 12;
  const yearGrid = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => startDecadeYear + idx),
    [startDecadeYear]
  );

  const openForField = (field: 'start' | 'end') => {
    const targetIso = field === 'start' ? startDate : endDate;
    if (targetIso) {
      const [y, m] = targetIso.split('-').map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
    }
    setPickerMode('days');
    setSelectingField(field);
    setIsOpen(true);
  };

  const applyPreset = (presetId: '30d' | '3m' | '6m' | 'ytd' | 'all') => {
    const anchorStr = maxLogDate || new Date().toISOString().split('T')[0];
    const [ay, am, ad] = anchorStr.split('-').map(Number);
    const anchorDate = new Date(ay, am - 1, ad);

    if (presetId === 'all') {
      onChangeRange(minLogDate || anchorStr, anchorStr);
      setIsOpen(false);
      return;
    }

    if (presetId === 'ytd') {
      onChangeRange(`${ay}-01-01`, anchorStr);
      setIsOpen(false);
      return;
    }

    const startObj = new Date(anchorDate);
    if (presetId === '30d') startObj.setDate(startObj.getDate() - 30);
    if (presetId === '3m') startObj.setMonth(startObj.getMonth() - 3);
    if (presetId === '6m') startObj.setMonth(startObj.getMonth() - 6);

    onChangeRange(
      toLocalISO(startObj.getFullYear(), startObj.getMonth(), startObj.getDate()),
      anchorStr
    );
    setIsOpen(false);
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

  const handleDayClick = (isoClicked: string) => {
    if (selectingField === 'start') {
      if (endDate && isoClicked > endDate) {
        onChangeRange(isoClicked, isoClicked);
      } else {
        onChangeRange(isoClicked, endDate || isoClicked);
      }
      setSelectingField('end');
    } else {
      if (startDate && isoClicked < startDate) {
        onChangeRange(isoClicked, startDate);
      } else {
        onChangeRange(startDate || isoClicked, isoClicked);
      }
      setIsOpen(false);
    }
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
    <View className="bg-vaultBg border border-vaultBorder rounded-2xl p-2.5 gap-2.5">
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        className="grow-0"
        contentContainerStyle={styles.presetRow}
      >
        <Text className="text-slate-400 text-[11px] font-semibold mr-0.5">
          Presets:
        </Text>
        {(
          [
            { id: '30d', label: 'Last 30D' },
            { id: '3m', label: '3 Months' },
            { id: '6m', label: '6 Months' },
            { id: 'ytd', label: 'This Year' },
            { id: 'all', label: 'All Time' },
          ] as Array<{ id: '30d' | '3m' | '6m' | 'ytd' | 'all'; label: string }>
        ).map((p) => (
          <TouchableOpacity
            key={p.id}
            className="px-2.5 py-[5px] rounded-[9px] bg-vaultSurface border border-vaultBorder"
            onPress={() => applyPreset(p.id)}
            activeOpacity={0.75}
          >
            <Text className="text-slate-300 text-[11px] font-semibold">
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View className="flex-row items-center gap-2">
        <TouchableOpacity
          className={`flex-1 flex-row items-center gap-2 rounded-xl px-2.5 py-2 border ${
            isOpen && selectingField === 'start'
              ? 'border-vaultAmber bg-amber-500/10'
              : 'border-vaultBorder bg-vaultSurface'
          }`}
          onPress={() => openForField('start')}
        >
          <Calendar color="#fbbf24" size={15} />
          <View className="flex-1">
            <Text className="text-slate-400 text-[9px] font-bold tracking-[0.5px]">
              FROM
            </Text>
            <Text className="text-white text-xs font-extrabold mt-0.5" numberOfLines={1}>
              {formatPrettyDate(startDate)}
            </Text>
          </View>
        </TouchableOpacity>

        <ArrowRight color="#64748b" size={16} />

        <TouchableOpacity
          className={`flex-1 flex-row items-center gap-2 rounded-xl px-2.5 py-2 border ${
            isOpen && selectingField === 'end'
              ? 'border-vaultAmber bg-amber-500/10'
              : 'border-vaultBorder bg-vaultSurface'
          }`}
          onPress={() => openForField('end')}
        >
          <Calendar color="#34d399" size={15} />
          <View className="flex-1">
            <Text className="text-slate-400 text-[9px] font-bold tracking-[0.5px]">
              TO
            </Text>
            <Text className="text-white text-xs font-extrabold mt-0.5" numberOfLines={1}>
              {formatPrettyDate(endDate)}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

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

              <View className="items-center gap-[3px]">
                {pickerMode === 'days' && (
                  <View className="flex-row gap-1.5">
                    <TouchableOpacity
                      className="flex-row items-center gap-1 bg-slate-800 border border-slate-700 rounded-[9px] px-[9px] py-1"
                      onPress={() => setPickerMode('months')}
                    >
                      <Text className="text-white text-xs font-bold">
                        {MONTHS_FULL[viewMonth]}
                      </Text>
                      <ChevronDown color="#fbbf24" size={12} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="flex-row items-center gap-1 bg-slate-800 border border-slate-700 rounded-[9px] px-[9px] py-1"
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
                    className="flex-row items-center gap-1 bg-slate-800 border border-slate-700 rounded-[9px] px-[9px] py-1"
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

                <Text className="text-amber-400 text-[10px] font-semibold">
                  {selectingField === 'start' ? 'Tap Start Date' : 'Tap End Date'}
                </Text>
              </View>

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
                    const isStart = cell.iso === startDate;
                    const isEnd = cell.iso === endDate;
                    const inRange =
                      Boolean(startDate && endDate) &&
                      cell.iso > startDate &&
                      cell.iso < endDate;
                    const hasLog = Boolean(logDateSet?.has(cell.iso));

                    return (
                      <TouchableOpacity
                        key={cell.iso}
                        className={`h-9 rounded-[11px] justify-center items-center relative ${
                          isStart || isEnd
                            ? 'bg-vaultAmber'
                            : inRange
                              ? 'bg-amber-500/15'
                              : ''
                        }`}
                        style={styles.seventhCol}
                        onPress={() => handleDayClick(cell.iso)}
                      >
                        <Text
                          className={`text-xs ${
                            isStart || isEnd
                              ? 'text-vaultBg font-black'
                              : inRange
                                ? 'text-amber-200 font-semibold'
                                : 'text-slate-200 font-semibold'
                          }`}
                        >
                          {cell.day}
                        </Text>
                        {hasLog && !isStart && !isEnd && (
                          <View className="w-1 h-1 rounded-full bg-emerald-400 absolute bottom-1" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <View className="flex-row justify-between items-center mt-3.5 pt-2.5 border-t border-vaultBorder">
              <View className="flex-row items-center gap-1.5">
                <View className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <Text className="text-slate-400 text-[11px]">Refuel logged</Text>
              </View>

              <View className="flex-row gap-2">
                {pickerMode !== 'days' && (
                  <TouchableOpacity
                    className="bg-slate-800 px-2.5 py-1.5 rounded-[9px]"
                    onPress={() => setPickerMode('days')}
                  >
                    <Text className="text-amber-400 text-xs font-bold">Days</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  className="flex-row items-center gap-1 bg-vaultAmber px-3 py-1.5 rounded-[9px]"
                  onPress={() => setIsOpen(false)}
                >
                  <Check color="#020617" size={14} />
                  <Text className="text-vaultBg text-xs font-extrabold">
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 8,
  },
  seventhCol: {
    width: '14.28%',
  },
});