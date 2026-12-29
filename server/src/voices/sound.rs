//! Prepares the audio a voice made for being played.

use crate::ai::SAMPLE_RATE;

/// Every wave has quiet samples, so only a stretch of them can be silent: 10 ms.
const WINDOW: usize = SAMPLE_RATE as usize / 100;

/// The quietest sample that is heard: -50 dB of the loudest one possible.
const AUDIBLE: u16 = 104;

/// `samples` without the silence at the beginning, between sounds and at the end.
pub fn without_silence(samples: &[i16]) -> Vec<i16> {
    samples
        .chunks(WINDOW)
        .filter(|window| window.iter().any(|sample| sample.unsigned_abs() >= AUDIBLE))
        .flatten()
        .copied()
        .collect()
}

const BYTES_PER_SAMPLE: u16 = 2;

/// `samples` as a WAV file.
pub fn wav(samples: &[i16]) -> Vec<u8> {
    let data: Vec<u8> = samples.iter().copied().flat_map(i16::to_le_bytes).collect();
    // A WAV file holds at most 4 GB, which is a day of audio.
    let data_len = u32::try_from(data.len()).unwrap_or(u32::MAX);
    [
        b"RIFF".as_slice(),
        // Everything after this number: the rest of the header and the samples.
        &data_len.saturating_add(36).to_le_bytes(),
        b"WAVEfmt ",
        &16_u32.to_le_bytes(), // The length of the format, up to "data".
        &1_u16.to_le_bytes(),  // Uncompressed.
        &1_u16.to_le_bytes(),  // One channel.
        &SAMPLE_RATE.to_le_bytes(),
        &(SAMPLE_RATE * u32::from(BYTES_PER_SAMPLE)).to_le_bytes(),
        &BYTES_PER_SAMPLE.to_le_bytes(),
        &(BYTES_PER_SAMPLE * 8).to_le_bytes(),
        b"data",
        &data_len.to_le_bytes(),
        &data,
    ]
    .concat()
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 10 ms of a wave that is `loudest` at its peaks and silent between them.
    fn window(loudest: i16) -> Vec<i16> {
        [0, loudest, 0, -loudest].repeat(WINDOW / 4)
    }

    #[test]
    fn removes_silence_wherever_it_is() {
        let silence = window(0).repeat(3);
        let first = window(8_000);
        let second = window(-500);
        let sounds = [first.clone(), second.clone()].concat();

        for (case, samples) in [
            ("none", sounds.clone()),
            ("beginning", [silence.clone(), sounds.clone()].concat()),
            ("gap", [first, silence.clone(), second].concat()),
            ("end", [sounds.clone(), silence].concat()),
            (
                "end, shorter than a window",
                [sounds.clone(), vec![0; 7]].concat(),
            ),
        ] {
            assert_eq!(without_silence(&samples), sounds, "{case}");
        }
    }

    #[test]
    fn hears_what_is_not_quieter_than_the_threshold() {
        for (samples, is_heard) in [
            (window(103), false),
            (window(104), true),
            (vec![-103; WINDOW], false),
            (vec![-104; WINDOW], true),
            (vec![i16::MIN; WINDOW], true),
        ] {
            let expected = if is_heard {
                samples.clone()
            } else {
                Vec::new()
            };
            assert_eq!(without_silence(&samples), expected);
        }
    }

    #[test]
    fn leaves_nothing_of_only_silence() {
        assert!(without_silence(&window(50).repeat(4)).is_empty());
        assert!(without_silence(&[]).is_empty());
    }
}
