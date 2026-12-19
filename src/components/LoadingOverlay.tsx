// src/components/LoadingOverlay.tsx
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  Modal,
  Animated,
  Easing,
} from 'react-native';

interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
}

export default function LoadingOverlay({
  visible,
  message = 'Initializing MotoVault...',
}: LoadingOverlayProps) {
  const spinAnim = useRef(new Animated.Value(0)).current;
  const barAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;

    spinAnim.setValue(0);
    barAnim.setValue(0);

    const ringLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1600,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const barLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(barAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(barAnim, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    ringLoop.start();
    barLoop.start();

    return () => {
      ringLoop.stop();
      barLoop.stop();
    };
  }, [visible, spinAnim, barAnim]);

  if (!visible) return null;

  const spinRotate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const barTranslateX = barAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 196],
  });

  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View className="flex-1 bg-[#050814] justify-center items-center px-7">
        <View className="items-center w-full">
          <View className="w-[108px] h-[108px] justify-center items-center mb-[22px]">
            <Animated.View
              className="absolute w-[108px] h-[108px] rounded-full border-[2.5px] border-slate-700/55 border-t-vaultAmber border-r-vaultAmber/50"
              style={{ transform: [{ rotate: spinRotate }] }}
            />
            <Image
              source={require('../../assets/icon.png')}
              className="w-[78px] h-[78px] rounded-[20px] overflow-hidden"
              resizeMode="cover"
            />
          </View>

          <Text className="text-white text-[22px] font-extrabold tracking-[0.3px]">
            MotoVault
          </Text>
          <Text className="text-slate-400 text-[13px] font-medium mt-2 text-center">
            {message}
          </Text>

          <View className="w-[240px] h-[5px] rounded-full bg-vaultBorder overflow-hidden mt-[22px]">
            <Animated.View
              className="w-[44px] h-[5px] rounded-full bg-vaultAmber"
              style={{ transform: [{ translateX: barTranslateX }] }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}