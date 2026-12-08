import React, { useEffect, useId, useRef, useState } from 'react';
import { ExerciseId } from '../types/calisthenics';

interface ExerciseIllustrationProps {
  exerciseId: ExerciseId;
  animated?: boolean;
  paused?: boolean;
  tempoMs?: number;
  interactiveOrbit?: boolean;
  className?: string;
}

interface Pt {
  x: number;
  y: number;
}

type MuscleHighlight = 'chest' | 'shoulders' | 'arms' | 'back' | 'abs' | 'glutes' | 'quads' | 'calves';

interface VectorPose {
  view?: 'side' | 'top';
  head: Pt;
  neck: Pt;
  shoulderF: Pt;
  elbowF: Pt;
  handF: Pt;
  shoulderB: Pt;
  elbowB: Pt;
  handB: Pt;
  hip: Pt;
  kneeF: Pt;
  ankleF: Pt;
  toeF: Pt;
  kneeB: Pt;
  ankleB: Pt;
  toeB: Pt;
  highlights: MuscleHighlight[];
  matGroundY?: number;
}

const FLOOR_Y = 184;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Pt, b: Pt, t: number): Pt {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function interpolatePose(a: VectorPose, b: VectorPose, t: number): VectorPose {
  return {
    view: a.view ?? 'side',
    head: lerpPt(a.head, b.head, t),
    neck: lerpPt(a.neck, b.neck, t),
    shoulderF: lerpPt(a.shoulderF, b.shoulderF, t),
    elbowF: lerpPt(a.elbowF, b.elbowF, t),
    handF: lerpPt(a.handF, b.handF, t),
    shoulderB: lerpPt(a.shoulderB, b.shoulderB, t),
    elbowB: lerpPt(a.elbowB, b.elbowB, t),
    handB: lerpPt(a.handB, b.handB, t),
    hip: lerpPt(a.hip, b.hip, t),
    kneeF: lerpPt(a.kneeF, b.kneeF, t),
    ankleF: lerpPt(a.ankleF, b.ankleF, t),
    toeF: lerpPt(a.toeF, b.toeF, t),
    kneeB: lerpPt(a.kneeB, b.kneeB, t),
    ankleB: lerpPt(a.ankleB, b.ankleB, t),
    toeB: lerpPt(a.toeB, b.toeB, t),
    highlights: a.highlights,
    matGroundY: a.matGroundY ?? FLOOR_Y,
  };
}

function multiKeyframePose(frames: VectorPose[], progress: number): VectorPose {
  const n = frames.length;
  if (n === 1) return frames[0];
  const scaled = progress * (n - 1);
  const idx = Math.min(n - 2, Math.floor(scaled));
  const localT = easeInOutSine(scaled - idx);
  return interpolatePose(frames[idx], frames[idx + 1], localT);
}

function getExercisePose(exerciseId: ExerciseId, progress: number): VectorPose {
  const pingPong =
    progress < 0.5
      ? easeInOutSine(progress * 2)
      : easeInOutSine((1 - progress) * 2);

  switch (exerciseId) {
    case 'push-ups': {
      // Grounded high plank -> chest lower, BOTH hands and feet firmly planted on FLOOR_Y (184)
      const top: VectorPose = {
        head: { x: 244, y: 112 },
        neck: { x: 224, y: 120 },
        shoulderF: { x: 218, y: 124 },
        elbowF: { x: 218, y: 154 },
        handF: { x: 220, y: FLOOR_Y },
        shoulderB: { x: 214, y: 121 },
        elbowB: { x: 215, y: 151 },
        handB: { x: 218, y: FLOOR_Y - 2 },
        hip: { x: 154, y: 144 },
        kneeF: { x: 112, y: 160 },
        ankleF: { x: 74, y: 173 },
        toeF: { x: 74, y: FLOOR_Y },
        kneeB: { x: 110, y: 158 },
        ankleB: { x: 72, y: 171 },
        toeB: { x: 72, y: FLOOR_Y - 2 },
        highlights: ['chest', 'arms', 'shoulders'],
      };
      const bottom: VectorPose = {
        head: { x: 246, y: 152 },
        neck: { x: 224, y: 156 },
        shoulderF: { x: 218, y: 160 },
        elbowF: { x: 194, y: 152 },
        handF: { x: 220, y: FLOOR_Y },
        shoulderB: { x: 214, y: 157 },
        elbowB: { x: 190, y: 149 },
        handB: { x: 218, y: FLOOR_Y - 2 },
        hip: { x: 152, y: 167 },
        kneeF: { x: 112, y: 174 },
        ankleF: { x: 74, y: 177 },
        toeF: { x: 74, y: FLOOR_Y },
        kneeB: { x: 110, y: 172 },
        ankleB: { x: 72, y: 175 },
        toeB: { x: 72, y: FLOOR_Y - 2 },
        highlights: ['chest', 'arms', 'shoulders'],
      };
      return interpolatePose(top, bottom, pingPong);
    }

    case 'wide-push-ups': {
      // Wide hand stance, slow deep chest drop with both feet anchored on mat
      const top: VectorPose = {
        head: { x: 242, y: 112 },
        neck: { x: 222, y: 120 },
        shoulderF: { x: 216, y: 125 },
        elbowF: { x: 226, y: 154 },
        handF: { x: 230, y: FLOOR_Y },
        shoulderB: { x: 212, y: 121 },
        elbowB: { x: 204, y: 150 },
        handB: { x: 204, y: FLOOR_Y - 4 },
        hip: { x: 152, y: 145 },
        kneeF: { x: 111, y: 161 },
        ankleF: { x: 74, y: 173 },
        toeF: { x: 74, y: FLOOR_Y },
        kneeB: { x: 109, y: 158 },
        ankleB: { x: 72, y: 170 },
        toeB: { x: 72, y: FLOOR_Y - 2 },
        highlights: ['chest', 'shoulders'],
      };
      const bottom: VectorPose = {
        head: { x: 244, y: 156 },
        neck: { x: 222, y: 161 },
        shoulderF: { x: 216, y: 164 },
        elbowF: { x: 205, y: 146 },
        handF: { x: 230, y: FLOOR_Y },
        shoulderB: { x: 212, y: 160 },
        elbowB: { x: 195, y: 142 },
        handB: { x: 204, y: FLOOR_Y - 4 },
        hip: { x: 150, y: 170 },
        kneeF: { x: 111, y: 175 },
        ankleF: { x: 74, y: 177 },
        toeF: { x: 74, y: FLOOR_Y },
        kneeB: { x: 109, y: 173 },
        ankleB: { x: 72, y: 175 },
        toeB: { x: 72, y: FLOOR_Y - 2 },
        highlights: ['chest', 'shoulders'],
      };
      return interpolatePose(top, bottom, pingPong);
    }

    case 'diamond-push-ups': {
      // Close-grip triceps press, elbows tucked tightly back toward ribs
      const top: VectorPose = {
        head: { x: 242, y: 110 },
        neck: { x: 222, y: 118 },
        shoulderF: { x: 215, y: 122 },
        elbowF: { x: 213, y: 153 },
        handF: { x: 215, y: FLOOR_Y },
        shoulderB: { x: 213, y: 120 },
        elbowB: { x: 212, y: 152 },
        handB: { x: 214, y: FLOOR_Y - 1 },
        hip: { x: 152, y: 144 },
        kneeF: { x: 111, y: 160 },
        ankleF: { x: 74, y: 173 },
        toeF: { x: 74, y: FLOOR_Y },
        kneeB: { x: 109, y: 158 },
        ankleB: { x: 72, y: 171 },
        toeB: { x: 72, y: FLOOR_Y - 2 },
        highlights: ['arms', 'chest'],
      };
      const bottom: VectorPose = {
        head: { x: 244, y: 150 },
        neck: { x: 222, y: 155 },
        shoulderF: { x: 215, y: 158 },
        elbowF: { x: 185, y: 153 },
        handF: { x: 215, y: FLOOR_Y },
        shoulderB: { x: 213, y: 156 },
        elbowB: { x: 184, y: 151 },
        handB: { x: 214, y: FLOOR_Y - 1 },
        hip: { x: 151, y: 167 },
        kneeF: { x: 111, y: 174 },
        ankleF: { x: 74, y: 177 },
        toeF: { x: 74, y: FLOOR_Y },
        kneeB: { x: 109, y: 172 },
        ankleB: { x: 72, y: 175 },
        toeB: { x: 72, y: FLOOR_Y - 2 },
        highlights: ['arms', 'chest'],
      };
      return interpolatePose(top, bottom, pingPong);
    }

    case 'pike-push-ups': {
      // Inverted V pike press targeting shoulders
      const top: VectorPose = {
        head: { x: 196, y: 132 },
        neck: { x: 190, y: 116 },
        shoulderF: { x: 192, y: 120 },
        elbowF: { x: 204, y: 152 },
        handF: { x: 218, y: FLOOR_Y },
        shoulderB: { x: 188, y: 118 },
        elbowB: { x: 200, y: 150 },
        handB: { x: 214, y: FLOOR_Y - 2 },
        hip: { x: 154, y: 74 },
        kneeF: { x: 124, y: 128 },
        ankleF: { x: 96, y: 176 },
        toeF: { x: 108, y: FLOOR_Y },
        kneeB: { x: 120, y: 126 },
        ankleB: { x: 92, y: 174 },
        toeB: { x: 104, y: FLOOR_Y - 2 },
        highlights: ['shoulders', 'arms'],
      };
      const bottom: VectorPose = {
        head: { x: 224, y: 162 },
        neck: { x: 206, y: 146 },
        shoulderF: { x: 206, y: 148 },
        elbowF: { x: 190, y: 156 },
        handF: { x: 218, y: FLOOR_Y },
        shoulderB: { x: 202, y: 146 },
        elbowB: { x: 186, y: 154 },
        handB: { x: 214, y: FLOOR_Y - 2 },
        hip: { x: 156, y: 84 },
        kneeF: { x: 125, y: 132 },
        ankleF: { x: 96, y: 176 },
        toeF: { x: 108, y: FLOOR_Y },
        kneeB: { x: 121, y: 130 },
        ankleB: { x: 92, y: 174 },
        toeB: { x: 104, y: FLOOR_Y - 2 },
        highlights: ['shoulders', 'arms'],
      };
      return interpolatePose(top, bottom, pingPong);
    }

    case 'superman-back-extension': {
      // Prone on floor -> lift chest, pull elbows back into W-squeeze, lift legs slightly
      const rest: VectorPose = {
        head: { x: 234, y: 171 },
        neck: { x: 216, y: 176 },
        shoulderF: { x: 212, y: 177 },
        elbowF: { x: 242, y: 178 },
        handF: { x: 270, y: 180 },
        shoulderB: { x: 210, y: 175 },
        elbowB: { x: 240, y: 176 },
        handB: { x: 268, y: 178 },
        hip: { x: 148, y: 177 },
        kneeF: { x: 108, y: 179 },
        ankleF: { x: 70, y: 180 },
        toeF: { x: 58, y: 182 },
        kneeB: { x: 106, y: 177 },
        ankleB: { x: 68, y: 178 },
        toeB: { x: 56, y: 180 },
        highlights: ['back', 'glutes'],
      };
      const lift: VectorPose = {
        head: { x: 232, y: 146 },
        neck: { x: 214, y: 154 },
        shoulderF: { x: 208, y: 158 },
        elbowF: { x: 184, y: 150 },
        handF: { x: 202, y: 134 },
        shoulderB: { x: 206, y: 155 },
        elbowB: { x: 182, y: 147 },
        handB: { x: 200, y: 131 },
        hip: { x: 148, y: 177 },
        kneeF: { x: 108, y: 168 },
        ankleF: { x: 70, y: 157 },
        toeF: { x: 58, y: 154 },
        kneeB: { x: 106, y: 166 },
        ankleB: { x: 68, y: 155 },
        toeB: { x: 56, y: 152 },
        highlights: ['back', 'glutes'],
      };
      return interpolatePose(rest, lift, pingPong);
    }

    case 'reverse-snow-angels': {
      // Clean overhead top-down view on exercise mat: arms sweep from overhead Y to hip A
      const overhead: VectorPose = {
        view: 'top',
        head: { x: 160, y: 60 },
        neck: { x: 160, y: 78 },
        shoulderF: { x: 182, y: 84 },
        elbowF: { x: 196, y: 56 },
        handF: { x: 184, y: 32 },
        shoulderB: { x: 138, y: 84 },
        elbowB: { x: 124, y: 56 },
        handB: { x: 136, y: 32 },
        hip: { x: 160, y: 134 },
        kneeF: { x: 172, y: 164 },
        ankleF: { x: 172, y: 190 },
        toeF: { x: 174, y: 196 },
        kneeB: { x: 148, y: 164 },
        ankleB: { x: 148, y: 190 },
        toeB: { x: 146, y: 196 },
        highlights: ['back', 'shoulders'],
      };
      const midT: VectorPose = {
        ...overhead,
        elbowF: { x: 214, y: 84 },
        handF: { x: 244, y: 88 },
        elbowB: { x: 106, y: 84 },
        handB: { x: 76, y: 88 },
      };
      const downHips: VectorPose = {
        ...overhead,
        elbowF: { x: 202, y: 112 },
        handF: { x: 186, y: 140 },
        elbowB: { x: 118, y: 112 },
        handB: { x: 134, y: 140 },
      };
      return multiKeyframePose([overhead, midT, downHips, midT, overhead], progress);
    }

    case 'bodyweight-squats': {
      // Standing upright -> deep parallel squat with hands clasped in front
      const stand: VectorPose = {
        head: { x: 166, y: 42 },
        neck: { x: 164, y: 58 },
        shoulderF: { x: 162, y: 65 },
        elbowF: { x: 182, y: 86 },
        handF: { x: 196, y: 72 },
        shoulderB: { x: 158, y: 64 },
        elbowB: { x: 178, y: 85 },
        handB: { x: 194, y: 71 },
        hip: { x: 154, y: 112 },
        kneeF: { x: 160, y: 148 },
        ankleF: { x: 156, y: 180 },
        toeF: { x: 174, y: FLOOR_Y },
        kneeB: { x: 152, y: 148 },
        ankleB: { x: 148, y: 180 },
        toeB: { x: 166, y: FLOOR_Y },
        highlights: ['quads', 'glutes'],
      };
      const squat: VectorPose = {
        head: { x: 174, y: 78 },
        neck: { x: 166, y: 92 },
        shoulderF: { x: 162, y: 98 },
        elbowF: { x: 192, y: 114 },
        handF: { x: 214, y: 106 },
        shoulderB: { x: 158, y: 97 },
        elbowB: { x: 188, y: 113 },
        handB: { x: 212, y: 105 },
        hip: { x: 126, y: 140 },
        kneeF: { x: 178, y: 142 },
        ankleF: { x: 156, y: 180 },
        toeF: { x: 174, y: FLOOR_Y },
        kneeB: { x: 170, y: 141 },
        ankleB: { x: 148, y: 180 },
        toeB: { x: 166, y: FLOOR_Y },
        highlights: ['quads', 'glutes'],
      };
      return interpolatePose(stand, squat, pingPong);
    }

    case 'reverse-lunges': {
      // Standing -> alternating left/right step back into crisp 90/90 lunge
      const stand: VectorPose = {
        head: { x: 164, y: 42 },
        neck: { x: 162, y: 58 },
        shoulderF: { x: 160, y: 65 },
        elbowF: { x: 152, y: 94 },
        handF: { x: 166, y: 106 },
        shoulderB: { x: 156, y: 64 },
        elbowB: { x: 168, y: 92 },
        handB: { x: 182, y: 96 },
        hip: { x: 156, y: 112 },
        kneeF: { x: 160, y: 148 },
        ankleF: { x: 158, y: 180 },
        toeF: { x: 176, y: FLOOR_Y },
        kneeB: { x: 154, y: 148 },
        ankleB: { x: 152, y: 180 },
        toeB: { x: 170, y: FLOOR_Y },
        highlights: ['quads', 'glutes'],
      };
      const lungeF: VectorPose = {
        head: { x: 166, y: 66 },
        neck: { x: 162, y: 82 },
        shoulderF: { x: 160, y: 88 },
        elbowF: { x: 150, y: 116 },
        handF: { x: 168, y: 120 },
        shoulderB: { x: 156, y: 87 },
        elbowB: { x: 172, y: 112 },
        handB: { x: 190, y: 102 },
        hip: { x: 152, y: 132 },
        kneeF: { x: 196, y: 134 },
        ankleF: { x: 196, y: 180 },
        toeF: { x: 214, y: FLOOR_Y },
        kneeB: { x: 132, y: 170 },
        ankleB: { x: 96, y: 174 },
        toeB: { x: 102, y: FLOOR_Y },
        highlights: ['quads', 'glutes'],
      };
      const lungeB: VectorPose = {
        ...lungeF,
        kneeF: lungeF.kneeB,
        ankleF: lungeF.ankleB,
        toeF: lungeF.toeB,
        kneeB: lungeF.kneeF,
        ankleB: lungeF.ankleF,
        toeB: lungeF.toeF,
      };
      return multiKeyframePose([stand, lungeF, stand, lungeB, stand], progress);
    }

    case 'glute-bridges': {
      // Lying supine on floor (feet flat at FLOOR_Y, knees bent) -> drive hips high
      const down: VectorPose = {
        head: { x: 76, y: 170 },
        neck: { x: 94, y: 176 },
        shoulderF: { x: 102, y: 176 },
        elbowF: { x: 124, y: 180 },
        handF: { x: 150, y: FLOOR_Y },
        shoulderB: { x: 100, y: 174 },
        elbowB: { x: 122, y: 178 },
        handB: { x: 148, y: FLOOR_Y - 2 },
        hip: { x: 162, y: 176 },
        kneeF: { x: 202, y: 140 },
        ankleF: { x: 222, y: 178 },
        toeF: { x: 240, y: FLOOR_Y },
        kneeB: { x: 198, y: 138 },
        ankleB: { x: 218, y: 176 },
        toeB: { x: 236, y: FLOOR_Y - 2 },
        highlights: ['glutes', 'quads'],
      };
      const up: VectorPose = {
        head: { x: 76, y: 172 },
        neck: { x: 94, y: 174 },
        shoulderF: { x: 102, y: 172 },
        elbowF: { x: 124, y: 180 },
        handF: { x: 150, y: FLOOR_Y },
        shoulderB: { x: 100, y: 170 },
        elbowB: { x: 122, y: 178 },
        handB: { x: 148, y: FLOOR_Y - 2 },
        hip: { x: 156, y: 142 },
        kneeF: { x: 206, y: 132 },
        ankleF: { x: 222, y: 178 },
        toeF: { x: 240, y: FLOOR_Y },
        kneeB: { x: 202, y: 130 },
        ankleB: { x: 218, y: 176 },
        toeB: { x: 236, y: FLOOR_Y - 2 },
        highlights: ['glutes', 'quads'],
      };
      return interpolatePose(down, up, pingPong);
    }

    case 'calf-raises': {
      // Standing flat -> rising high onto balls of feet (toes stay planted on FLOOR_Y)
      const flat: VectorPose = {
        head: { x: 162, y: 44 },
        neck: { x: 160, y: 60 },
        shoulderF: { x: 158, y: 67 },
        elbowF: { x: 148, y: 94 },
        handF: { x: 158, y: 112 },
        shoulderB: { x: 154, y: 66 },
        elbowB: { x: 144, y: 93 },
        handB: { x: 154, y: 111 },
        hip: { x: 156, y: 114 },
        kneeF: { x: 158, y: 148 },
        ankleF: { x: 156, y: 178 },
        toeF: { x: 174, y: FLOOR_Y },
        kneeB: { x: 152, y: 148 },
        ankleB: { x: 150, y: 178 },
        toeB: { x: 168, y: FLOOR_Y },
        highlights: ['calves'],
      };
      const peak: VectorPose = {
        head: { x: 164, y: 34 },
        neck: { x: 162, y: 50 },
        shoulderF: { x: 160, y: 57 },
        elbowF: { x: 150, y: 84 },
        handF: { x: 160, y: 102 },
        shoulderB: { x: 156, y: 56 },
        elbowB: { x: 146, y: 83 },
        handB: { x: 156, y: 101 },
        hip: { x: 158, y: 104 },
        kneeF: { x: 160, y: 138 },
        ankleF: { x: 158, y: 167 },
        toeF: { x: 174, y: FLOOR_Y },
        kneeB: { x: 154, y: 138 },
        ankleB: { x: 152, y: 167 },
        toeB: { x: 168, y: FLOOR_Y },
        highlights: ['calves'],
      };
      return interpolatePose(flat, peak, pingPong);
    }

    case 'dead-bug': {
      // Supine core brace -> alternating opposite arm & leg extend cleanly out
      const center: VectorPose = {
        head: { x: 88, y: 170 },
        neck: { x: 106, y: 174 },
        shoulderF: { x: 112, y: 173 },
        elbowF: { x: 114, y: 146 },
        handF: { x: 114, y: 120 },
        shoulderB: { x: 110, y: 171 },
        elbowB: { x: 112, y: 144 },
        handB: { x: 112, y: 118 },
        hip: { x: 166, y: 176 },
        kneeF: { x: 168, y: 138 },
        ankleF: { x: 204, y: 138 },
        toeF: { x: 212, y: 132 },
        kneeB: { x: 164, y: 136 },
        ankleB: { x: 200, y: 136 },
        toeB: { x: 208, y: 130 },
        highlights: ['abs'],
      };
      const extA: VectorPose = {
        ...center,
        elbowF: { x: 84, y: 168 },
        handF: { x: 56, y: 166 },
        kneeB: { x: 204, y: 166 },
        ankleB: { x: 242, y: 168 },
        toeB: { x: 252, y: 164 },
      };
      const extB: VectorPose = {
        ...center,
        elbowB: { x: 84, y: 168 },
        handB: { x: 56, y: 166 },
        kneeF: { x: 204, y: 166 },
        ankleF: { x: 242, y: 168 },
        toeF: { x: 252, y: 164 },
      };
      return multiKeyframePose([center, extA, center, extB, center], progress);
    }

    case 'plank-shoulder-taps': {
      // Grounded high plank with alternating hand tap to opposite shoulder
      const base: VectorPose = {
        head: { x: 242, y: 112 },
        neck: { x: 222, y: 120 },
        shoulderF: { x: 216, y: 124 },
        elbowF: { x: 218, y: 154 },
        handF: { x: 220, y: FLOOR_Y },
        shoulderB: { x: 212, y: 121 },
        elbowB: { x: 214, y: 151 },
        handB: { x: 216, y: FLOOR_Y - 2 },
        hip: { x: 154, y: 144 },
        kneeF: { x: 112, y: 160 },
        ankleF: { x: 74, y: 173 },
        toeF: { x: 74, y: FLOOR_Y },
        kneeB: { x: 110, y: 158 },
        ankleB: { x: 72, y: 171 },
        toeB: { x: 72, y: FLOOR_Y - 2 },
        highlights: ['abs', 'shoulders'],
      };
      const tapF: VectorPose = {
        ...base,
        elbowF: { x: 224, y: 142 },
        handF: { x: 212, y: 122 },
      };
      const tapB: VectorPose = {
        ...base,
        elbowB: { x: 222, y: 139 },
        handB: { x: 216, y: 124 },
      };
      return multiKeyframePose([base, tapF, base, tapB, base], progress);
    }

    case 'forearm-plank': {
      // Forearms & elbows resting firmly on mat + feet firmly planted on FLOOR_Y
      const braceA: VectorPose = {
        head: { x: 246, y: 140 },
        neck: { x: 226, y: 145 },
        shoulderF: { x: 218, y: 148 },
        elbowF: { x: 218, y: FLOOR_Y - 2 },
        handF: { x: 248, y: FLOOR_Y },
        shoulderB: { x: 214, y: 145 },
        elbowB: { x: 214, y: FLOOR_Y - 4 },
        handB: { x: 244, y: FLOOR_Y - 2 },
        hip: { x: 152, y: 156 },
        kneeF: { x: 110, y: 166 },
        ankleF: { x: 72, y: 174 },
        toeF: { x: 72, y: FLOOR_Y },
        kneeB: { x: 108, y: 164 },
        ankleB: { x: 70, y: 172 },
        toeB: { x: 70, y: FLOOR_Y - 2 },
        highlights: ['abs', 'shoulders'],
      };
      const braceB: VectorPose = {
        ...braceA,
        hip: { x: 152, y: 154 },
        shoulderF: { x: 218, y: 146 },
        head: { x: 246, y: 138 },
      };
      return interpolatePose(braceA, braceB, pingPong);
    }

    case 'high-knee-march': {
      // Standing upright with alternating high-knee drives and natural opposite arm swing
      const mid: VectorPose = {
        head: { x: 164, y: 42 },
        neck: { x: 162, y: 58 },
        shoulderF: { x: 160, y: 65 },
        elbowF: { x: 152, y: 94 },
        handF: { x: 168, y: 102 },
        shoulderB: { x: 156, y: 64 },
        elbowB: { x: 158, y: 94 },
        handB: { x: 172, y: 100 },
        hip: { x: 156, y: 112 },
        kneeF: { x: 160, y: 148 },
        ankleF: { x: 158, y: 180 },
        toeF: { x: 176, y: FLOOR_Y },
        kneeB: { x: 154, y: 148 },
        ankleB: { x: 152, y: 180 },
        toeB: { x: 170, y: FLOOR_Y },
        highlights: ['abs', 'quads'],
      };
      const driveF: VectorPose = {
        ...mid,
        elbowF: { x: 142, y: 90 },
        handF: { x: 154, y: 108 },
        elbowB: { x: 166, y: 92 },
        handB: { x: 188, y: 78 },
        kneeF: { x: 196, y: 106 },
        ankleF: { x: 194, y: 142 },
        toeF: { x: 206, y: 146 },
      };
      const driveB: VectorPose = {
        ...mid,
        elbowB: { x: 142, y: 90 },
        handB: { x: 154, y: 108 },
        elbowF: { x: 166, y: 92 },
        handF: { x: 188, y: 78 },
        kneeB: { x: 196, y: 106 },
        ankleB: { x: 194, y: 142 },
        toeB: { x: 206, y: 146 },
      };
      return multiKeyframePose([mid, driveF, mid, driveB, mid], progress);
    }

    case 'mountain-climbers': {
      // High plank on floor -> rapid alternating knee drives toward chest
      const plankA: VectorPose = {
        head: { x: 242, y: 114 },
        neck: { x: 222, y: 122 },
        shoulderF: { x: 216, y: 126 },
        elbowF: { x: 218, y: 154 },
        handF: { x: 220, y: FLOOR_Y },
        shoulderB: { x: 212, y: 123 },
        elbowB: { x: 214, y: 151 },
        handB: { x: 216, y: FLOOR_Y - 2 },
        hip: { x: 152, y: 144 },
        kneeF: { x: 188, y: 152 },
        ankleF: { x: 170, y: 176 },
        toeF: { x: 174, y: FLOOR_Y - 4 },
        kneeB: { x: 112, y: 160 },
        ankleB: { x: 74, y: 173 },
        toeB: { x: 74, y: FLOOR_Y },
        highlights: ['abs', 'quads'],
      };
      const plankB: VectorPose = {
        ...plankA,
        kneeF: plankA.kneeB,
        ankleF: plankA.ankleB,
        toeF: plankA.toeB,
        kneeB: plankA.kneeF,
        ankleB: plankA.ankleF,
        toeB: plankA.toeF,
      };
      return multiKeyframePose([plankA, plankB, plankA], progress);
    }

    case 'burpees-step-back': {
      // Standing reach -> crouch hands to floor -> full grounded plank -> crouch -> stand reach
      const standReach: VectorPose = {
        head: { x: 166, y: 42 },
        neck: { x: 164, y: 58 },
        shoulderF: { x: 162, y: 65 },
        elbowF: { x: 166, y: 38 },
        handF: { x: 170, y: 16 },
        shoulderB: { x: 158, y: 64 },
        elbowB: { x: 162, y: 37 },
        handB: { x: 166, y: 15 },
        hip: { x: 156, y: 112 },
        kneeF: { x: 160, y: 148 },
        ankleF: { x: 156, y: 180 },
        toeF: { x: 174, y: FLOOR_Y },
        kneeB: { x: 152, y: 148 },
        ankleB: { x: 148, y: 180 },
        toeB: { x: 166, y: FLOOR_Y },
        highlights: ['quads', 'chest', 'abs'],
      };
      const crouch: VectorPose = {
        head: { x: 196, y: 118 },
        neck: { x: 182, y: 128 },
        shoulderF: { x: 180, y: 134 },
        elbowF: { x: 196, y: 158 },
        handF: { x: 204, y: FLOOR_Y },
        shoulderB: { x: 176, y: 132 },
        elbowB: { x: 192, y: 156 },
        handB: { x: 200, y: FLOOR_Y - 2 },
        hip: { x: 136, y: 154 },
        kneeF: { x: 174, y: 150 },
        ankleF: { x: 156, y: 180 },
        toeF: { x: 174, y: FLOOR_Y },
        kneeB: { x: 168, y: 148 },
        ankleB: { x: 148, y: 180 },
        toeB: { x: 166, y: FLOOR_Y },
        highlights: ['quads', 'chest', 'abs'],
      };
      const plank: VectorPose = {
        head: { x: 242, y: 114 },
        neck: { x: 222, y: 122 },
        shoulderF: { x: 216, y: 126 },
        elbowF: { x: 218, y: 154 },
        handF: { x: 220, y: FLOOR_Y },
        shoulderB: { x: 212, y: 123 },
        elbowB: { x: 214, y: 151 },
        handB: { x: 216, y: FLOOR_Y - 2 },
        hip: { x: 154, y: 144 },
        kneeF: { x: 112, y: 160 },
        ankleF: { x: 74, y: 173 },
        toeF: { x: 74, y: FLOOR_Y },
        kneeB: { x: 110, y: 158 },
        ankleB: { x: 72, y: 171 },
        toeB: { x: 72, y: FLOOR_Y - 2 },
        highlights: ['quads', 'chest', 'abs'],
      };
      return multiKeyframePose([standReach, crouch, plank, crouch, standReach], progress);
    }
  }
}

export const ExerciseIllustration: React.FC<ExerciseIllustrationProps> = ({
  exerciseId,
  animated = true,
  paused = false,
  tempoMs = 2600,
  className = '',
}) => {
  const uid = useId();
  const topGlowId = `topGlow-${uid}`;
  const stageBgId = `stageBg-${uid}`;
  const [progress, setProgress] = useState<number>(0.42);
  const startRef = useRef<number | null>(null);
  const pausedProgressRef = useRef<number>(0.42);

  useEffect(() => {
    startRef.current = null;
    pausedProgressRef.current = 0.42;
    setProgress(0.42);
  }, [exerciseId]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!animated || paused || prefersReduced) {
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (startRef.current === null) {
        startRef.current = now - pausedProgressRef.current * tempoMs;
      }
      const next = ((now - startRef.current) % tempoMs) / tempoMs;
      pausedProgressRef.current = next;
      setProgress(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [animated, paused, tempoMs]);

  const pose = getExercisePose(exerciseId, progress);
  const isTop = pose.view === 'top';
  const has = (m: MuscleHighlight) => pose.highlights.includes(m);

  const farTone = '#B4AEA4';
  const nearTone = '#EDE8E0';
  const accentGlow = '#EA580C';
  const goldGlow = '#D4AF5A';

  if (isTop) {
    // Clean top-down mat vector illustration for Reverse Snow Angels
    return (
      <div
        className={`relative w-full h-full select-none overflow-hidden bg-[#0B0D13] ${className}`}
        role="img"
        aria-label={`Animated exercise illustration for ${exerciseId.replace(/-/g, ' ')}`}
      >
        <svg viewBox="0 0 320 220" className="w-full h-full block" aria-hidden="true">
          <defs>
            <radialGradient id={topGlowId} cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#1B2130" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#0B0D13" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect width="320" height="220" fill={`url(#${topGlowId})`} />

          {/* Exercise mat from overhead */}
          <rect x="92" y="18" width="136" height="184" rx="14" fill="#181D27" stroke="#2D3546" strokeWidth="1.5" />

          {/* Sweep arc guides */}
          <path
            d="M 184 32 A 56 56 0 0 1 186 140"
            fill="none"
            stroke={goldGlow}
            strokeOpacity="0.32"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <path
            d="M 136 32 A 56 56 0 0 0 134 140"
            fill="none"
            stroke={goldGlow}
            strokeOpacity="0.32"
            strokeWidth="2"
            strokeDasharray="4 4"
          />

          {/* Left & Right Arms */}
          <path
            d={`M ${pose.shoulderB.x} ${pose.shoulderB.y} L ${pose.elbowB.x} ${pose.elbowB.y} L ${pose.handB.x} ${pose.handB.y}`}
            fill="none"
            stroke={nearTone}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M ${pose.shoulderF.x} ${pose.shoulderF.y} L ${pose.elbowF.x} ${pose.elbowF.y} L ${pose.handF.x} ${pose.handF.y}`}
            fill="none"
            stroke={nearTone}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={pose.handB.x} cy={pose.handB.y} r="5.5" fill={nearTone} />
          <circle cx={pose.handF.x} cy={pose.handF.y} r="5.5" fill={nearTone} />

          {/* Legs */}
          <path
            d={`M ${pose.hip.x - 10} ${pose.hip.y} L ${pose.kneeB.x} ${pose.kneeB.y} L ${pose.ankleB.x} ${pose.ankleB.y}`}
            fill="none"
            stroke={farTone}
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M ${pose.hip.x + 10} ${pose.hip.y} L ${pose.kneeF.x} ${pose.kneeF.y} L ${pose.ankleF.x} ${pose.ankleF.y}`}
            fill="none"
            stroke={nearTone}
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Torso */}
          <path
            d="M 136 82 Q 160 76 184 82 L 176 138 Q 160 143 144 138 Z"
            fill={nearTone}
          />
          {/* Highlighted Back / Rear Delts */}
          <path
            d="M 140 86 Q 160 80 180 86 L 173 116 Q 160 120 147 116 Z"
            fill={accentGlow}
            opacity="0.72"
          />

          {/* Head */}
          <circle cx={pose.head.x} cy={pose.head.y} r="13" fill={nearTone} />
        </svg>
      </div>
    );
  }

  // Midpoint helpers for clean torso/muscle zones
  const midTorso = {
    x: (pose.neck.x + pose.hip.x) * 0.5,
    y: (pose.neck.y + pose.hip.y) * 0.5,
  };
  const midThighF = {
    x: (pose.hip.x + pose.kneeF.x) * 0.5,
    y: (pose.hip.y + pose.kneeF.y) * 0.5,
  };
  const midCalfF = {
    x: (pose.kneeF.x + pose.ankleF.x) * 0.5,
    y: (pose.kneeF.y + pose.ankleF.y) * 0.5,
  };
  const midArmF = {
    x: (pose.shoulderF.x + pose.elbowF.x) * 0.5,
    y: (pose.shoulderF.y + pose.elbowF.y) * 0.5,
  };

  // Ground shadow bounds
  const shadowMinX = Math.min(pose.handF.x, pose.handB.x, pose.toeF.x, pose.toeB.x, pose.ankleF.x, pose.hip.x) - 18;
  const shadowMaxX = Math.max(pose.handF.x, pose.handB.x, pose.toeF.x, pose.toeB.x, pose.ankleF.x, pose.hip.x) + 18;
  const shadowCx = (shadowMinX + shadowMaxX) * 0.5;
  const shadowRx = Math.max(36, (shadowMaxX - shadowMinX) * 0.52);

  return (
    <div
      className={`relative w-full h-full select-none overflow-hidden bg-[#0B0D13] ${className}`}
      role="img"
      aria-label={`Animated exercise illustration for ${exerciseId.replace(/-/g, ' ')}`}
    >
      <svg viewBox="0 0 320 220" className="w-full h-full block" aria-hidden="true">
        <defs>
          <radialGradient id={stageBgId} cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#171C28" />
            <stop offset="100%" stopColor="#0B0D13" />
          </radialGradient>
        </defs>

        <rect width="320" height="220" fill={`url(#${stageBgId})`} />

        {/* Grounded Studio Mat Line */}
        <rect x="28" y={FLOOR_Y} width="264" height="8" rx="4" fill="#1C2230" />
        <line
          x1="28"
          y1={FLOOR_Y}
          x2="292"
          y2={FLOOR_Y}
          stroke={goldGlow}
          strokeOpacity="0.38"
          strokeWidth="1.5"
        />

        {/* Soft Floor Contact Shadow */}
        <ellipse
          cx={shadowCx}
          cy={FLOOR_Y + 1}
          rx={shadowRx}
          ry="4.5"
          fill="#000000"
          fillOpacity="0.55"
        />

        {/* FAR LEG (subtle darker shade for crisp silhouette separation) */}
        <path
          d={`M ${pose.hip.x} ${pose.hip.y} L ${pose.kneeB.x} ${pose.kneeB.y} L ${pose.ankleB.x} ${pose.ankleB.y}`}
          fill="none"
          stroke={farTone}
          strokeWidth="14"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={`M ${pose.ankleB.x} ${pose.ankleB.y} L ${pose.toeB.x} ${pose.toeB.y}`}
          fill="none"
          stroke={farTone}
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* FAR ARM */}
        <path
          d={`M ${pose.shoulderB.x} ${pose.shoulderB.y} L ${pose.elbowB.x} ${pose.elbowB.y} L ${pose.handB.x} ${pose.handB.y}`}
          fill="none"
          stroke={farTone}
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={pose.handB.x} cy={pose.handB.y} r="4.5" fill={farTone} />

        {/* TORSO & NECK */}
        <path
          d={`M ${pose.hip.x} ${pose.hip.y} L ${pose.neck.x} ${pose.neck.y}`}
          fill="none"
          stroke={nearTone}
          strokeWidth="21"
          strokeLinecap="round"
        />
        <path
          d={`M ${pose.neck.x} ${pose.neck.y} L ${pose.head.x} ${pose.head.y}`}
          fill="none"
          stroke={nearTone}
          strokeWidth="9"
          strokeLinecap="round"
        />

        {/* HEAD (clean minimalist rounded silhouette) */}
        <circle cx={pose.head.x} cy={pose.head.y} r="12.5" fill={nearTone} />

        {/* NEAR LEG */}
        <path
          d={`M ${pose.hip.x} ${pose.hip.y} L ${pose.kneeF.x} ${pose.kneeF.y} L ${pose.ankleF.x} ${pose.ankleF.y}`}
          fill="none"
          stroke={nearTone}
          strokeWidth="15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={`M ${pose.ankleF.x} ${pose.ankleF.y} L ${pose.toeF.x} ${pose.toeF.y}`}
          fill="none"
          stroke={nearTone}
          strokeWidth="8.5"
          strokeLinecap="round"
        />

        {/* ACTIVE MUSCLE HIGHLIGHTS (soft translucent coral-amber overlays) */}
        {has('chest') && (
          <ellipse
            cx={lerp(pose.neck.x, midTorso.x, 0.35)}
            cy={lerp(pose.neck.y, midTorso.y, 0.35)}
            rx="10"
            ry="8"
            fill={accentGlow}
            opacity="0.72"
          />
        )}
        {has('abs') && (
          <ellipse
            cx={midTorso.x}
            cy={midTorso.y}
            rx="9"
            ry="11"
            fill={accentGlow}
            opacity="0.7"
          />
        )}
        {has('back') && (
          <ellipse
            cx={lerp(pose.neck.x, midTorso.x, 0.45)}
            cy={lerp(pose.neck.y, midTorso.y, 0.45)}
            rx="11"
            ry="8"
            fill={accentGlow}
            opacity="0.72"
          />
        )}
        {has('glutes') && (
          <circle cx={pose.hip.x} cy={pose.hip.y} r="10.5" fill={accentGlow} opacity="0.74" />
        )}
        {has('quads') && (
          <path
            d={`M ${lerp(pose.hip.x, midThighF.x, 0.3)} ${lerp(pose.hip.y, midThighF.y, 0.3)} L ${lerp(midThighF.x, pose.kneeF.x, 0.5)} ${lerp(midThighF.y, pose.kneeF.y, 0.5)}`}
            fill="none"
            stroke={accentGlow}
            strokeWidth="11"
            strokeLinecap="round"
            opacity="0.74"
          />
        )}
        {has('calves') && (
          <path
            d={`M ${lerp(pose.kneeF.x, midCalfF.x, 0.25)} ${lerp(pose.kneeF.y, midCalfF.y, 0.25)} L ${lerp(midCalfF.x, pose.ankleF.x, 0.45)} ${lerp(midCalfF.y, pose.ankleF.y, 0.45)}`}
            fill="none"
            stroke={accentGlow}
            strokeWidth="9.5"
            strokeLinecap="round"
            opacity="0.78"
          />
        )}

        {/* NEAR ARM */}
        <path
          d={`M ${pose.shoulderF.x} ${pose.shoulderF.y} L ${pose.elbowF.x} ${pose.elbowF.y} L ${pose.handF.x} ${pose.handF.y}`}
          fill="none"
          stroke={nearTone}
          strokeWidth="11.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {has('shoulders') && (
          <circle cx={pose.shoulderF.x} cy={pose.shoulderF.y} r="7.5" fill={accentGlow} opacity="0.78" />
        )}
        {has('arms') && (
          <path
            d={`M ${pose.shoulderF.x} ${pose.shoulderF.y} L ${midArmF.x} ${midArmF.y} L ${pose.elbowF.x} ${pose.elbowF.y}`}
            fill="none"
            stroke={accentGlow}
            strokeWidth="8.5"
            strokeLinecap="round"
            opacity="0.75"
          />
        )}
        <circle cx={pose.handF.x} cy={pose.handF.y} r="5" fill={nearTone} />
      </svg>
    </div>
  );
};
