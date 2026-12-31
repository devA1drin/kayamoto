/// Deterministic Mulberry32 PRNG matching the original JS implementation bit-for-bit.
pub struct Rng(u32);

impl Rng {
    pub fn new(seed: u32) -> Self { Self(seed) }

    pub fn next_f64(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x6d2b79f5);
        let mut t = self.0;
        t = (t ^ (t >> 15)).wrapping_mul(t | 1);
        t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
        ((t ^ (t >> 14)) as f64) / 4294967296.0
    }

    pub fn rand_int(&mut self, min: i64, max: i64) -> i64 {
        min + (self.next_f64() * ((max - min + 1) as f64)).floor() as i64
    }

    pub fn pick<'a, T>(&mut self, items: &'a [T]) -> &'a T {
        let i = (self.next_f64() * (items.len() as f64)).floor() as usize;
        &items[i.min(items.len() - 1)]
    }

    pub fn shuffle<T: Clone>(&mut self, items: &[T]) -> Vec<T> {
        let mut out = items.to_vec();
        for i in (1..out.len()).rev() {
            let j = (self.next_f64() * ((i + 1) as f64)).floor() as usize;
            out.swap(i, j);
        }
        out
    }
}
