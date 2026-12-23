/* ==========================================================================
   ATELIER — Trophy Definitions & Unlock Engine (18 Engraved Studio Seals)
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  const TROPHIES = [
    // Category 1: Studio Foundations
    {
      id: 'first_study',
      category: 'Studio Foundations',
      title: 'First Study',
      description: 'Complete your first daily challenge in any studio game.',
      icon: 'first',
      evaluate: (state, stats) => ({
        unlocked: stats.totalCompleted >= 1,
        progress: Math.min(stats.totalCompleted, 1),
        target: 1
      })
    },
    {
      id: 'full_studio',
      category: 'Studio Foundations',
      title: 'Full Studio',
      description: 'Complete all 6 daily games in a single day.',
      icon: 'grid',
      evaluate: (state, stats) => ({
        unlocked: stats.fullDays >= 1,
        progress: Math.min(stats.maxGamesInOneDay, 6),
        target: 6
      })
    },
    {
      id: 'renaissance_eye',
      category: 'Studio Foundations',
      title: 'Renaissance Eye',
      description: 'Play and complete at least one daily edition of all 6 games.',
      icon: 'compass',
      evaluate: (state, stats) => {
        const count = Atelier.GAMES.filter((g) => stats.byGame[g.id].played >= 1).length;
        return { unlocked: count >= 6, progress: count, target: 6 };
      }
    },

    // Category 2: Streaks & Dedication
    {
      id: 'streak_3',
      category: 'Streaks & Dedication',
      title: 'Sketchbook Habit',
      description: 'Maintain a 3-day Studio Streak.',
      icon: 'flame',
      evaluate: (state, stats) => ({
        unlocked: stats.bestStudioStreak >= 3,
        progress: Math.min(stats.bestStudioStreak, 3),
        target: 3
      })
    },
    {
      id: 'streak_7',
      category: 'Streaks & Dedication',
      title: 'Weekly Residency',
      description: 'Maintain a 7-day Studio Streak.',
      icon: 'flame',
      evaluate: (state, stats) => ({
        unlocked: stats.bestStudioStreak >= 7,
        progress: Math.min(stats.bestStudioStreak, 7),
        target: 7
      })
    },
    {
      id: 'streak_30',
      category: 'Streaks & Dedication',
      title: 'Master’s Discipline',
      description: 'Maintain a 30-day Studio Streak.',
      icon: 'crown',
      evaluate: (state, stats) => ({
        unlocked: stats.bestStudioStreak >= 30,
        progress: Math.min(stats.bestStudioStreak, 30),
        target: 30
      })
    },
    {
      id: 'perfect_week',
      category: 'Streaks & Dedication',
      title: 'Perfect Week',
      description: 'Complete all 6 daily games for 7 consecutive days.',
      icon: 'seal',
      evaluate: (state, stats) => ({
        unlocked: stats.bestFullStreak >= 7,
        progress: Math.min(stats.bestFullStreak, 7),
        target: 7
      })
    },
    {
      id: 'archivist_25',
      category: 'Streaks & Dedication',
      title: 'Archivist',
      description: 'Log 25 completed daily games across the studio.',
      icon: 'book',
      evaluate: (state, stats) => ({
        unlocked: stats.totalCompleted >= 25,
        progress: Math.min(stats.totalCompleted, 25),
        target: 25
      })
    },
    {
      id: 'centurion_100',
      category: 'Streaks & Dedication',
      title: 'Centurion',
      description: 'Log 100 completed daily games across the studio.',
      icon: 'book',
      evaluate: (state, stats) => ({
        unlocked: stats.totalCompleted >= 100,
        progress: Math.min(stats.totalCompleted, 100),
        target: 100
      })
    },

    // Category 3: Discipline Mastery
    {
      id: 'hex_wizard',
      category: 'Discipline Mastery',
      title: 'Hex Whisperer',
      description: 'Score 98% or higher in a daily Hexcode challenge.',
      icon: 'hash',
      evaluate: (state, stats) => ({
        unlocked: stats.byGame.hexcode.bestScore >= 98,
        progress: Math.min(stats.byGame.hexcode.bestScore, 98),
        target: 98
      })
    },
    {
      id: 'hex_speed',
      category: 'Discipline Mastery',
      title: 'Quick Eyedropper',
      description: 'Crack a daily Hexcode (92%+) in 2 tries or fewer.',
      icon: 'hash',
      evaluate: (state) => {
        const hit = Object.keys(state.days).some((dk) => {
          const r = state.days[dk].hexcode;
          return r && r.score >= 92 && r.attempts > 0 && r.attempts <= 2;
        });
        return { unlocked: hit, progress: hit ? 1 : 0, target: 1 };
      }
    },
    {
      id: 'chroma_zen',
      category: 'Discipline Mastery',
      title: 'Chromatic Zen',
      description: 'Complete a daily Chroma 5×5 gradient mosaic at or under Par moves (100%).',
      icon: 'mosaic',
      evaluate: (state, stats) => ({
        unlocked: stats.byGame.chroma.bestScore >= 100,
        progress: Math.min(stats.byGame.chroma.bestScore, 100),
        target: 100
      })
    },
    {
      id: 'mixlab_alchemist',
      category: 'Discipline Mastery',
      title: 'Color Alchemist',
      description: 'Nail a daily Mixlab paint recipe with 98% or higher accuracy.',
      icon: 'flask',
      evaluate: (state, stats) => ({
        unlocked: stats.byGame.mixlab.bestScore >= 98,
        progress: Math.min(stats.byGame.mixlab.bestScore, 98),
        target: 98
      })
    },
    {
      id: 'mixlab_fast',
      category: 'Discipline Mastery',
      title: 'Intuitive Painter',
      description: 'Solve a daily Mixlab recipe (92%+) in 3 tries or fewer.',
      icon: 'flask',
      evaluate: (state) => {
        const hit = Object.keys(state.days).some((dk) => {
          const r = state.days[dk].mixlab;
          return r && r.score >= 92 && r.attempts > 0 && r.attempts <= 3;
        });
        return { unlocked: hit, progress: hit ? 1 : 0, target: 1 };
      }
    },
    {
      id: 'stroke_master',
      category: 'Discipline Mastery',
      title: 'Steady Brush',
      description: 'Score 88% or higher across all 3 daily Stroke drawing prompts.',
      icon: 'brush',
      evaluate: (state, stats) => ({
        unlocked: stats.byGame.stroke.bestScore >= 88,
        progress: Math.min(stats.byGame.stroke.bestScore, 88),
        target: 88
      })
    },
    {
      id: 'swatches_perfect',
      category: 'Discipline Mastery',
      title: 'Albers Scholar',
      description: 'Score a perfect 6/6 (100%) in daily Swatches.',
      icon: 'eye',
      evaluate: (state, stats) => ({
        unlocked: stats.byGame.swatches.bestScore >= 100,
        progress: Math.min(stats.byGame.swatches.bestScore, 100),
        target: 100
      })
    },
    {
      id: 'recall_master',
      category: 'Discipline Mastery',
      title: 'Photographic Eye',
      description: 'Score 92% or higher across all 5 daily Recall color memory rounds.',
      icon: 'eye',
      evaluate: (state, stats) => ({
        unlocked: stats.byGame.recall.bestScore >= 92,
        progress: Math.min(stats.byGame.recall.bestScore, 92),
        target: 92
      })
    },

    // Category 4: Special Honors
    {
      id: 'curators_gold',
      category: 'Special Honors',
      title: 'Dean’s List',
      description: 'Score 90% or higher on all 6 daily games in a single day.',
      icon: 'crown',
      evaluate: (state) => {
        const hit = Object.keys(state.days).some((dk) => {
          const day = state.days[dk];
          return Atelier.GAMES.every((g) => day[g.id] && day[g.id].score >= 90);
        });
        return { unlocked: hit, progress: hit ? 1 : 0, target: 1 };
      }
    }
  ];

  Atelier.trophies = {
    LIST: TROPHIES,
    CATEGORIES: ['Studio Foundations', 'Streaks & Dedication', 'Discipline Mastery', 'Special Honors'],
    getById: function (id) {
      return TROPHIES.find((t) => t.id === id) || null;
    }
  };
})(window);
