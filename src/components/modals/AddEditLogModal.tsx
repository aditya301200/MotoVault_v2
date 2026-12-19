// src/components/modals/AddEditLogModal.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { X } from 'lucide-react-native';
import { VehicleLogRow, ProcessedFuelLog } from '../../types/motovault';
import {
  getTodayISTISO,
  getCurrentISTTime24,
  isJupiterVehicle,
  getPreviousJupiterOdometer,
  getJupiterEstimatedKmpl,
  calculateSmartFuelPoints,
  normalizeDate,
} from '../../utils/calculations';
import MobileSingleDatePicker from '../MobileSingleDatePicker';

interface AddEditLogModalProps {
  visible: boolean;
  onClose: () => void;
  mode: 'fuel' | 'maintenance';
  editingLog: VehicleLogRow | null;
  logsChronological: ProcessedFuelLog[];
  logDateSet?: Set<string>;
  onSave: (payload: Partial<VehicleLogRow>, existingId?: string) => Promise<void> | void;
}

const VEHICLES = [
  "Aditya's Bike (Apache RTR 160 4V)",
  "Abhijit's Scooty (Jupiter)",
];

const STATIONS = [
  'Dwaraka Service Station (IndianOil)',
  'Other IndianOil Pump',
  'Other Petrol Pump',
];

const PAYMENT_METHODS = [
  'HDFC IndianOil Credit Card (5% Fuel Points)',
  'UPI / Cash',
  'Other Card',
];

const SERVICE_TYPES = [
  'Engine Oil Change',
  'General Service',
  'Chain Clean & Lube',
  'Puncture / Tyre Repair',
  'Brake Pad / Disc',
  'Battery / Electrical',
  'Other Maintenance',
];

export default function AddEditLogModal({
  visible,
  onClose,
  mode,
  editingLog,
  logsChronological,
  logDateSet,
  onSave,
}: AddEditLogModalProps) {
  const [entryType, setEntryType] = useState<'fuel' | 'maintenance'>(mode);
  const [logDate, setLogDate] = useState(getTodayISTISO());
  const [fillTime, setFillTime] = useState(getCurrentISTTime24());
  const [vehicle, setVehicle] = useState(VEHICLES[0]);
  const [rider, setRider] = useState('Aditya Das');
  const [entryMode, setEntryMode] = useState('Trip B Reset (Direct KMs Driven)');
  const [odoAfter, setOdoAfter] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [litres, setLitres] = useState('');
  const [totalCost, setTotalCost] = useState('');
  const [station, setStation] = useState(STATIONS[0]);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [serviceType, setServiceType] = useState(SERVICE_TYPES[0]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!visible) return;
    setErrorMsg('');

    if (editingLog) {
      const isMaint = editingLog.entry_type === 'maintenance';
      setEntryType(isMaint ? 'maintenance' : 'fuel');
      setLogDate(normalizeDate(editingLog.log_date));
      setFillTime(editingLog.fill_time || getCurrentISTTime24(editingLog.created_at || new Date()));
      const v = editingLog.vehicle || VEHICLES[0];
      setVehicle(isJupiterVehicle(v) ? VEHICLES[1] : VEHICLES[0]);
      setRider(editingLog.rider || (isJupiterVehicle(v) ? 'Abhijit Das' : 'Aditya Das'));
      setEntryMode(
        editingLog.entry_mode ||
          (isJupiterVehicle(v)
            ? 'Odometer Reading (Auto from Last Odo)'
            : 'Trip B Reset (Direct KMs Driven)')
      );
      setOdoAfter(editingLog.odo_after ? String(editingLog.odo_after) : '');
      setDistanceKm(editingLog.distance_km ? String(editingLog.distance_km) : '');
      setLitres(editingLog.litres ? String(editingLog.litres) : '');
      setTotalCost(editingLog.total_cost ? String(editingLog.total_cost) : '');
      setStation(editingLog.station || STATIONS[0]);
      setPaymentMethod(editingLog.payment_method || PAYMENT_METHODS[0]);
      setServiceType(editingLog.service_type || SERVICE_TYPES[0]);
      setNotes(editingLog.notes || '');
    } else {
      const isJup = mode === 'fuel' ? false : false;
      setEntryType(mode);
      setLogDate(getTodayISTISO());
      setFillTime(getCurrentISTTime24());
      setVehicle(VEHICLES[0]);
      setRider(isJup ? 'Abhijit Das' : 'Aditya Das');
      setEntryMode('Trip B Reset (Direct KMs Driven)');
      setOdoAfter('');
      setDistanceKm('');
      setLitres('');
      setTotalCost('');
      setStation(STATIONS[0]);
      setPaymentMethod(PAYMENT_METHODS[0]);
      setServiceType(SERVICE_TYPES[0]);
      setNotes('');
    }
  }, [visible, mode, editingLog]);

  const isJup = isJupiterVehicle(vehicle);

  const prevJupiterOdo = useMemo(() => {
    if (!isJup) return 0;
    return getPreviousJupiterOdometer(
      logsChronological,
      logDate,
      editingLog?.id ?? null,
      fillTime
    );
  }, [isJup, logsChronological, logDate, editingLog?.id, fillTime]);

  const jupiterEstKmpl = useMemo(
    () => getJupiterEstimatedKmpl(logsChronological),
    [logsChronological]
  );

  const computedDistance = useMemo(() => {
    if (entryType === 'maintenance') return 0;
    if (isJup) {
      const odo = Number(odoAfter) || 0;
      if (odo > 0 && prevJupiterOdo > 0 && odo > prevJupiterOdo) {
        return +(odo - prevJupiterOdo).toFixed(1);
      }
      return 0;
    }
    return +(Number(distanceKm) || 0).toFixed(1);
  }, [entryType, isJup, odoAfter, prevJupiterOdo, distanceKm]);

  const computedPricePerLitre = useMemo(() => {
    const l = Number(litres) || 0;
    const c = Number(totalCost) || 0;
    return l > 0 && c > 0 ? +(c / l).toFixed(2) : 0;
  }, [litres, totalCost]);

  const computedKmpl = useMemo(() => {
    const l = Number(litres) || 0;
    if (computedDistance > 0 && l > 0) {
      return +(computedDistance / l).toFixed(2);
    }
    if (isJup && (Number(odoAfter) || 0) > 0 && prevJupiterOdo === 0) {
      return jupiterEstKmpl;
    }
    return 0;
  }, [computedDistance, litres, isJup, odoAfter, prevJupiterOdo, jupiterEstKmpl]);

  const computedFuelPoints = useMemo(() => {
    if (entryType === 'maintenance') return 0;
    if (!paymentMethod.toLowerCase().includes('hdfc')) return 0;
    const cost = Number(totalCost) || 0;
    if (cost <= 0) return 0;

    const ym = logDate.slice(0, 7);
    const existingMonthFP = logsChronological
      .filter((l) => l.id !== editingLog?.id && l.isoDate?.startsWith(ym))
      .reduce((sum, l) => sum + Math.round(Number(l.fuel_points) || 0), 0);

    return calculateSmartFuelPoints(cost, existingMonthFP, ym);
  }, [entryType, paymentMethod, totalCost, logDate, logsChronological, editingLog?.id]);

  const handleSelectVehicle = (nextVehicle: string) => {
    setVehicle(nextVehicle);
    const nextIsJup = isJupiterVehicle(nextVehicle);
    setRider(nextIsJup ? 'Abhijit Das' : 'Aditya Das');
    setEntryMode(
      nextIsJup
        ? 'Odometer Reading (Auto from Last Odo)'
        : 'Trip B Reset (Direct KMs Driven)'
    );
  };

  const handleSave = async () => {
    setErrorMsg('');
    const cost = Number(totalCost) || 0;
    if (cost <= 0) {
      setErrorMsg('Please enter a valid total cost.');
      return;
    }

    if (entryType === 'fuel') {
      const l = Number(litres) || 0;
      if (l <= 0) {
        setErrorMsg('Please enter litres refilled.');
        return;
      }
      if (isJup && !(Number(odoAfter) > 0)) {
        setErrorMsg('Please enter the current odometer reading for Jupiter.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload: Partial<VehicleLogRow> = {
        entry_type: entryType,
        log_date: logDate,
        fill_time: fillTime,
        vehicle,
        rider,
        entry_mode: entryType === 'fuel' ? entryMode : 'Maintenance',
        odo_before: entryType === 'fuel' && isJup ? prevJupiterOdo : 0,
        odo_after: entryType === 'fuel' && isJup ? Number(odoAfter) || 0 : 0,
        distance_km: computedDistance,
        litres: entryType === 'fuel' ? +(Number(litres) || 0).toFixed(2) : 0,
        total_cost: +cost.toFixed(2),
        price_per_litre: computedPricePerLitre,
        mileage_kmpl: computedKmpl,
        fuel_cost_per_km:
          computedDistance > 0 ? +(cost / computedDistance).toFixed(2) : 0,
        station,
        payment_method: paymentMethod,
        fuel_points: computedFuelPoints,
        service_type: entryType === 'maintenance' ? serviceType : null,
        notes: notes.trim() || null,
      };

      await onSave(payload, editingLog?.id);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-vaultBg/85 justify-end"
      >
        <View className="bg-vaultSurface border-t border-vaultBorder rounded-t-[24px] max-h-[92%] p-4 gap-3">
          <View className="flex-row justify-between items-center">
            <View>
              <Text className="text-white text-base font-extrabold">
                {editingLog
                  ? entryType === 'maintenance'
                    ? 'Edit Service Log'
                    : 'Edit Fuel Log'
                  : entryType === 'maintenance'
                    ? 'Add Service Log'
                    : 'Add Fuel Log'}
              </Text>
              <Text className="text-slate-400 text-[11px] mt-0.5">
                {isJup ? 'Abhijit • Odometer mode' : 'Aditya • Trip B mode'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="p-1.5 rounded-[10px] bg-vaultBg"
            >
              <X color="#94a3b8" size={18} />
            </TouchableOpacity>
          </View>

          {!editingLog && (
            <View className="flex-row gap-2">
              {(['fuel', 'maintenance'] as const).map((t) => {
                const active = entryType === t;
                return (
                  <TouchableOpacity
                    key={t}
                    className={`flex-1 py-2 rounded-xl border items-center ${
                      active
                        ? 'bg-vaultAmber border-vaultAmber'
                        : 'bg-vaultBg border-vaultBorder'
                    }`}
                    onPress={() => setEntryType(t)}
                  >
                    <Text
                      className={`text-xs font-extrabold ${
                        active ? 'text-vaultBg' : 'text-slate-300'
                      }`}
                    >
                      {t === 'fuel' ? 'Fuel Log' : 'Service / Maintenance'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <ScrollView
            contentContainerClassName="gap-3 pb-4"
            showsVerticalScrollIndicator={false}
          >
            <View className="gap-1.5">
              <Text className="text-slate-300 text-xs font-semibold">Vehicle</Text>
              <View className="flex-row gap-2">
                {VEHICLES.map((v) => {
                  const active = vehicle === v;
                  return (
                    <TouchableOpacity
                      key={v}
                      className={`flex-1 py-2.5 px-2.5 rounded-xl border items-center ${
                        active
                          ? 'bg-sky-500/20 border-sky-400'
                          : 'bg-vaultBg border-vaultBorder'
                      }`}
                      onPress={() => handleSelectVehicle(v)}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          active ? 'text-sky-300' : 'text-slate-300'
                        }`}
                        numberOfLines={1}
                      >
                        {isJupiterVehicle(v) ? 'Jupiter' : 'Apache 160'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View className="gap-1.5">
              <Text className="text-slate-300 text-xs font-semibold">Date (IST)</Text>
              <MobileSingleDatePicker
                value={logDate}
                onChange={setLogDate}
                logDateSet={logDateSet}
              />
            </View>

            {entryType === 'fuel' ? (
              <>
                {isJup ? (
                  <View className="bg-vaultBg border border-vaultBorder rounded-xl p-3 gap-2">
                    <Text className="text-slate-400 text-[11px]">
                      Last Recorded Odometer:{' '}
                      <Text className="text-white font-bold">
                        {prevJupiterOdo > 0 ? `${prevJupiterOdo} km` : 'Baseline (First reading)'}
                      </Text>
                    </Text>
                    <View className="gap-1">
                      <Text className="text-slate-300 text-xs font-semibold">
                        Current Odometer (km)
                      </Text>
                      <TextInput
                        value={odoAfter}
                        onChangeText={setOdoAfter}
                        keyboardType="numeric"
                        placeholder="e.g. 14250"
                        placeholderTextColor="#64748b"
                        className="bg-vaultSurface border border-vaultBorder rounded-xl px-3 py-2.5 text-white text-sm"
                      />
                    </View>
                  </View>
                ) : (
                  <View className="gap-1.5">
                    <Text className="text-slate-300 text-xs font-semibold">
                      Trip B Distance (km)
                    </Text>
                    <TextInput
                      value={distanceKm}
                      onChangeText={setDistanceKm}
                      keyboardType="numeric"
                      placeholder="e.g. 285.5"
                      placeholderTextColor="#64748b"
                      className="bg-vaultBg border border-vaultBorder rounded-xl px-3 py-2.5 text-white text-sm"
                    />
                  </View>
                )}

                <View className="flex-row gap-2.5">
                  <View className="flex-1 gap-1.5">
                    <Text className="text-slate-300 text-xs font-semibold">
                      Litres
                    </Text>
                    <TextInput
                      value={litres}
                      onChangeText={setLitres}
                      keyboardType="numeric"
                      placeholder="e.g. 7.50"
                      placeholderTextColor="#64748b"
                      className="bg-vaultBg border border-vaultBorder rounded-xl px-3 py-2.5 text-white text-sm"
                    />
                  </View>
                  <View className="flex-1 gap-1.5">
                    <Text className="text-slate-300 text-xs font-semibold">
                      Total Cost (₹)
                    </Text>
                    <TextInput
                      value={totalCost}
                      onChangeText={setTotalCost}
                      keyboardType="numeric"
                      placeholder="e.g. 780"
                      placeholderTextColor="#64748b"
                      className="bg-vaultBg border border-vaultBorder rounded-xl px-3 py-2.5 text-white text-sm"
                    />
                  </View>
                </View>

                <View className="bg-vaultBg border border-vaultBorder rounded-xl p-3 flex-row justify-between">
                  <View>
                    <Text className="text-slate-400 text-[10px]">Est. Mileage</Text>
                    <Text className="text-emerald-400 text-xs font-extrabold mt-0.5">
                      {computedKmpl > 0 ? `${computedKmpl} km/L` : '—'}
                    </Text>
                  </View>
                  <View>
                    <Text className="text-slate-400 text-[10px]">Rate / L</Text>
                    <Text className="text-white text-xs font-extrabold mt-0.5">
                      {computedPricePerLitre > 0 ? `₹${computedPricePerLitre}` : '—'}
                    </Text>
                  </View>
                  <View>
                    <Text className="text-slate-400 text-[10px]">Fuel Points</Text>
                    <Text className="text-amber-400 text-xs font-extrabold mt-0.5">
                      {computedFuelPoints} FP
                    </Text>
                  </View>
                </View>

                <View className="gap-1.5">
                  <Text className="text-slate-300 text-xs font-semibold">Station</Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {STATIONS.map((s) => {
                      const active = station === s;
                      return (
                        <TouchableOpacity
                          key={s}
                          className={`px-2.5 py-2 rounded-xl border ${
                            active
                              ? 'bg-amber-500/20 border-vaultAmber'
                              : 'bg-vaultBg border-vaultBorder'
                          }`}
                          onPress={() => setStation(s)}
                        >
                          <Text
                            className={`text-[11px] font-bold ${
                              active ? 'text-amber-300' : 'text-slate-300'
                            }`}
                          >
                            {s.split(' (')[0]}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View className="gap-1.5">
                  <Text className="text-slate-300 text-xs font-semibold">
                    Payment Method
                  </Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {PAYMENT_METHODS.map((pm) => {
                      const active = paymentMethod === pm;
                      return (
                        <TouchableOpacity
                          key={pm}
                          className={`px-2.5 py-2 rounded-xl border ${
                            active
                              ? 'bg-emerald-500/20 border-emerald-400'
                              : 'bg-vaultBg border-vaultBorder'
                          }`}
                          onPress={() => setPaymentMethod(pm)}
                        >
                          <Text
                            className={`text-[11px] font-bold ${
                              active ? 'text-emerald-300' : 'text-slate-300'
                            }`}
                          >
                            {pm.split(' (')[0]}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </>
            ) : (
              <>
                <View className="gap-1.5">
                  <Text className="text-slate-300 text-xs font-semibold">
                    Service Type
                  </Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {SERVICE_TYPES.map((st) => {
                      const active = serviceType === st;
                      return (
                        <TouchableOpacity
                          key={st}
                          className={`px-2.5 py-2 rounded-xl border ${
                            active
                              ? 'bg-sky-500/20 border-sky-400'
                              : 'bg-vaultBg border-vaultBorder'
                          }`}
                          onPress={() => setServiceType(st)}
                        >
                          <Text
                            className={`text-[11px] font-bold ${
                              active ? 'text-sky-300' : 'text-slate-300'
                            }`}
                          >
                            {st}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View className="gap-1.5">
                  <Text className="text-slate-300 text-xs font-semibold">
                    Service Cost (₹)
                  </Text>
                  <TextInput
                    value={totalCost}
                    onChangeText={setTotalCost}
                    keyboardType="numeric"
                    placeholder="e.g. 650"
                    placeholderTextColor="#64748b"
                    className="bg-vaultBg border border-vaultBorder rounded-xl px-3 py-2.5 text-white text-sm"
                  />
                </View>
              </>
            )}

            <View className="gap-1.5">
              <Text className="text-slate-300 text-xs font-semibold">Notes</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Optional remarks..."
                placeholderTextColor="#64748b"
                className="bg-vaultBg border border-vaultBorder rounded-xl px-3 py-2.5 text-white text-sm"
              />
            </View>

            {errorMsg ? (
              <Text className="text-rose-400 text-xs font-semibold">
                {errorMsg}
              </Text>
            ) : null}
          </ScrollView>

          <View className="flex-row gap-2.5 pt-2.5 border-t border-vaultBorder">
            <TouchableOpacity
              className="flex-1 py-3 rounded-[13px] bg-vaultBg border border-slate-700 items-center"
              onPress={onClose}
              disabled={saving}
            >
              <Text className="text-slate-300 text-[13px] font-bold">Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="py-3 rounded-[13px] bg-vaultAmber items-center"
              style={{ flex: 1.4 }}
              onPress={handleSave}
              disabled={saving}
            >
              <Text className="text-vaultBg text-[13px] font-black">
                {saving ? 'Saving...' : 'Save Log'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}