import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import type { FormVideo } from '../../api/workoutTypes';
import { api } from '../../api/endpoints';
import { fonts, radii, makeStyles } from '../../theme';
import { dark } from '../../theme/palettes';
import { SlideUp } from '../../components/SlideUp';
import { OutlineButton } from '../../components/ui';
import { IconSquare } from '../../components/app';
import { useSession } from '../../state/session';
import { CloseSm, Loop, VideoOff } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'FormVideo'>;

const DEFAULT_CUES = ['Move with control through the full range.', 'Brace your core before each rep.', 'Stop if anything hurts.'];

/** The exercise's looping MuscleWiki clip and 2–3 form cues; cues only when there's no video or no connection. */
export default function FormVideoModal({ navigation, route }: Props) {
  const s = useStyles();
  const { exerciseId, name } = route.params;
  const gender = useSession().me?.profile?.gender ?? 'male';
  const [video, setVideo] = useState<FormVideo | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .exerciseVideo(exerciseId, gender)
      .then((v) => active && setVideo(v))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [exerciseId, gender]);

  const cues = video?.cues.length ? video.cues : route.params.cues?.length ? route.params.cues : DEFAULT_CUES;
  const loading = !video && !failed;

  return (
    <View style={s.root}>
      <Pressable style={s.backdrop} onPress={navigation.goBack} accessibilityLabel="Dismiss" />
      <SlideUp variant="pop" style={s.card}>
        <View style={s.head}>
          <View style={{ flex: 1 }}>
            <Text style={s.eyebrow}>Form video</Text>
            <Text style={s.title} numberOfLines={1}>
              {name ?? ''}
            </Text>
          </View>
          <IconSquare icon={CloseSm} tone="surface" size={40} onPress={navigation.goBack} label="Close" />
        </View>

        {loading ? (
          <View style={[s.player, { alignItems: 'center', justifyContent: 'center' }]}>
            <ActivityIndicator color={dark.gold} />
          </View>
        ) : video?.available && video.url ? (
          <Clip url={video.url} />
        ) : (
          <View style={s.unavailable}>
            <VideoOff width={18} height={18} />
            <Text style={s.unavailableText}>{failed ? 'Video needs a connection — follow the coaching cues below.' : 'No video for this exercise — follow the coaching cues below.'}</Text>
          </View>
        )}

        <Text style={s.cuesLabel}>Form cues</Text>
        {cues.map((cue, i) => (
          <View key={cue} style={[s.cue, { paddingTop: i ? 10 : 8 }]}>
            <View style={s.cueNum}>
              <Text style={s.cueNumText}>{i + 1}</Text>
            </View>
            <Text style={s.cueText}>{cue}</Text>
          </View>
        ))}

        <View style={{ paddingTop: 10 }}>
          <OutlineButton label="Close" onPress={navigation.goBack} />
        </View>
      </SlideUp>
    </View>
  );
}

/** The player is a native object: its settings are changed through it, not React state. */
function setLoop(player: VideoPlayer, value: boolean) {
  player.loop = value;
}

/**
 * The MuscleWiki clip (8–12 s), looping. MuscleWiki clips have no sound (video
 * track only), so there's no mute control. Loop is a toggle; tapping the video
 * pauses and resumes it. Streamed only: MuscleWiki doesn't allow storing them.
 */
function Clip({ url }: { url: string }) {
  const s = useStyles();
  const [loop, setLoopOn] = useState(true);
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  const { isPlaying } = useEvent(player, 'playingChange', {
    isPlaying: player.playing,
  });

  // Backup for looping: some Android players stop at the end even with `loop` set.
  useEventListener(player, 'playToEnd', () => {
    if (!loop) return;
    player.replay();
    player.play();
  });

  const toggleLoop = () => {
    setLoop(player, !loop);
    setLoopOn(!loop);
    // Turned back on after the clip ended: start it again.
    if (!loop && !player.playing) {
      player.replay();
      player.play();
    }
  };
  const togglePlaying = () => {
    if (player.playing) player.pause();
    else {
      // Ended (not looping): start from the beginning.
      if (player.duration > 0 && player.currentTime >= player.duration - 0.1) player.replay();
      player.play();
    }
  };

  return (
    <View style={s.player}>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} />
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={togglePlaying}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause video' : 'Play video'}
      >
        {!isPlaying ? (
          <View style={s.paused}>
            <Text style={s.pausedText}>▶</Text>
          </View>
        ) : null}
      </Pressable>
      <View style={s.pills}>
        <Pressable
          onPress={toggleLoop}
          hitSlop={6}
          style={[s.pill, loop && s.pillOn]}
          accessibilityRole="switch"
          accessibilityState={{ checked: loop }}
          accessibilityLabel="Loop"
        >
          <Loop width={12} height={12} tintColor={dark.textSoft} />
          <Text style={[s.pillText, loop && s.pillTextOn]}>{loop ? 'Loop on' : 'Loop off'}</Text>
        </Pressable>
      </View>
      <View style={[s.pill, s.source]} pointerEvents="none">
        <Text style={s.pillText}>MuscleWiki</Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, justifyContent: 'center', paddingHorizontal: 16 },
  backdrop: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 30 },
    shadowOpacity: 0.7,
    shadowRadius: 40,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  eyebrow: {
    fontFamily: fonts.extrabold,
    fontSize: 11,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    color: colors.gold,
  },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 20,
    color: colors.text,
    paddingTop: 4,
  },

  player: {
    marginTop: 14,
    height: 200,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    backgroundColor: dark.sheet,
  },
  pills: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    gap: 6,
  },
  // On the video, so the same in both themes.
  pill: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  pillText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 0.3,
    color: dark.textMuted,
  },
  pillOn: {
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderWidth: 1,
    borderColor: dark.goldBorder,
  },
  pillTextOn: { color: dark.gold },
  paused: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    marginTop: -26,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pausedText: { fontSize: 22, color: dark.text, marginLeft: 3 },
  source: { position: 'absolute', right: 12, bottom: 12 },

  unavailable: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
  },
  unavailableText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textWarm,
  },

  cuesLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textMuted,
    paddingTop: 16,
  },
  cue: { flexDirection: 'row', gap: 12 },
  cueNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.goldTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cueNumText: { fontFamily: fonts.extrabold, fontSize: 12, color: colors.gold },
  cueText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCue,
  },
}));
