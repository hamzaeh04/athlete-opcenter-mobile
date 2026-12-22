import { useEffect, useState } from 'react';

import { api } from '../../api/endpoints';
import type { FoodDetail, FoodResult, FoodSearch } from '../../api/nutritionTypes';

/** Foods from Spoonacular (through our server), searched as you type once there are 2 letters. */
export function useFoodSearch(term: string) {
  const [found, setFound] = useState<(FoodSearch & { term: string }) | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (term.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      api
        .foodSearch(term)
        .then((res) => {
          if (!active) return;
          setFailed(null);
          setFound({ ...res, term });
        })
        .catch(() => active && setFailed(term));
    }, 450);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term]);
  const answered = term.length >= 2 && found?.term === term;
  return {
    results: answered && found.configured ? found.results : [],
    searching: term.length >= 2 && !answered && failed !== term,
    failed: term.length >= 2 && failed === term,
    /** The server has no Spoonacular key. */
    off: answered && !found.configured,
    noMatches: answered && found.configured && !found.results.length,
  };
}

/** A tapped food's values per 100 g and its portion's weight: looked up only on a tap (it costs a Spoonacular point). */
export function useFoodPick() {
  const [loading, setLoading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pick = async (food: FoodResult): Promise<FoodDetail | null> => {
    setLoading(food.id);
    setError(null);
    try {
      return await api.food(food.id, food.unit);
    } catch {
      setError('Couldn’t load that food right now. Try again in a moment.');
      return null;
    } finally {
      setLoading(null);
    }
  };
  return { pick, loading, error };
}
