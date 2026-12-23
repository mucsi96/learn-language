//! The caller's day (legacy `TimezoneUtils`): the `X-Timezone` header names a
//! zone the way Java's `ZoneId.of` reads it, and the day runs from its local
//! midnight to the next, as UTC wall-clock times like the stored timestamps.

use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use chrono::{DateTime, FixedOffset, NaiveDate, NaiveDateTime, TimeDelta, TimeZone, Utc};
use chrono_tz::Tz;

use crate::error::AppError;

const HEADER: &str = "x-timezone";

/// The bounds of the caller's current day, in UTC.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct CallerDay {
    pub start: NaiveDateTime,
    pub next_start: NaiveDateTime,
}

impl<S: Send + Sync> FromRequestParts<S> for CallerDay {
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, _: &S) -> Result<Self, AppError> {
        let zone = parts
            .headers
            .get(HEADER)
            .and_then(|value| value.to_str().ok())
            .and_then(parse_zone)
            .ok_or(AppError::Invalid("Invalid timezone"))?;
        Ok(day_bounds(zone, Utc::now()))
    }
}

/// A zone `ZoneId.of` accepts: a fixed offset or a tz database region.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Zone {
    Fixed(FixedOffset),
    Region(Tz),
}

/// Java's `ZoneId.of`: `Z` and `±…` offsets, `UTC`, `GMT` and `UT` alone or
/// followed by an offset, otherwise a tz database id (case-sensitive).
pub fn parse_zone(id: &str) -> Option<Zone> {
    if id.len() <= 1 || id.starts_with(['+', '-']) {
        return parse_offset(id).map(Zone::Fixed);
    }
    let prefix = if id.starts_with("UTC") || id.starts_with("GMT") {
        3
    } else if id.starts_with("UT") {
        2
    } else {
        0
    };
    if prefix > 0 {
        let rest = &id[prefix..];
        if rest.is_empty() {
            return Some(Zone::Fixed(FixedOffset::east_opt(0)?));
        }
        if rest.starts_with(['+', '-']) {
            return parse_offset(rest).map(Zone::Fixed);
        }
    }
    id.parse::<Tz>().ok().map(Zone::Region)
}

/// Java's `ZoneOffset.of`: `Z`, `±h`, `±hh`, `±hh:mm`, `±hhmm`, `±hh:mm:ss`
/// or `±hhmmss`, within ±18:00.
fn parse_offset(id: &str) -> Option<FixedOffset> {
    if id == "Z" {
        return FixedOffset::east_opt(0);
    }
    let bytes = id.as_bytes();
    let sign = match bytes.first()? {
        b'+' => 1,
        b'-' => -1,
        _ => return None,
    };
    let digits = |at: usize| -> Option<i32> {
        let pair = bytes.get(at..at + 2)?;
        pair.iter()
            .all(u8::is_ascii_digit)
            .then(|| i32::from(pair[0] - b'0') * 10 + i32::from(pair[1] - b'0'))
    };
    let colon = |at: usize| (bytes.get(at) == Some(&b':')).then_some(());
    let (hours, minutes, seconds) = match bytes.len() {
        2 => (single_digit(bytes[1])?, 0, 0),
        3 => (digits(1)?, 0, 0),
        5 => (digits(1)?, digits(3)?, 0),
        6 => (digits(1)?, colon(3).and(digits(4))?, 0),
        7 => (digits(1)?, digits(3)?, digits(5)?),
        9 => (
            digits(1)?,
            colon(3).and(digits(4))?,
            colon(6).and(digits(7))?,
        ),
        _ => return None,
    };
    if hours > 18 || minutes > 59 || seconds > 59 || (hours == 18 && minutes + seconds > 0) {
        return None;
    }
    FixedOffset::east_opt(sign * (hours * 3600 + minutes * 60 + seconds))
}

fn single_digit(byte: u8) -> Option<i32> {
    byte.is_ascii_digit().then(|| i32::from(byte - b'0'))
}

/// The start of the zone's current day and of the next one, as UTC
/// wall-clock times (legacy `startOfDayUtc` and `startOfNextDayUtc`).
pub fn day_bounds(zone: Zone, now: DateTime<Utc>) -> CallerDay {
    match zone {
        Zone::Fixed(offset) => bounds_in(&offset, now),
        Zone::Region(tz) => bounds_in(&tz, now),
    }
}

fn bounds_in<Z: TimeZone>(zone: &Z, now: DateTime<Utc>) -> CallerDay {
    let today = now.with_timezone(zone).date_naive();
    CallerDay {
        start: start_of_day(zone, today),
        next_start: start_of_day(zone, today + TimeDelta::days(1)),
    }
}

/// Java's `LocalDate.atStartOfDay(zone)`: local midnight, the earlier instant
/// when midnight occurs twice, and the end of the gap when it does not occur.
fn start_of_day<Z: TimeZone>(zone: &Z, date: NaiveDate) -> NaiveDateTime {
    let mut local = date.and_hms_opt(0, 0, 0).expect("midnight exists");
    loop {
        if let Some(instant) = zone.from_local_datetime(&local).earliest() {
            return instant.naive_utc();
        }
        local += TimeDelta::minutes(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn offset(seconds: i32) -> Option<Zone> {
        Some(Zone::Fixed(FixedOffset::east_opt(seconds).unwrap()))
    }

    fn utc(value: &str) -> DateTime<Utc> {
        value.parse().unwrap()
    }

    fn naive(value: &str) -> NaiveDateTime {
        value.parse().unwrap()
    }

    #[test]
    fn region_ids() {
        assert_eq!(
            parse_zone("Europe/Zurich"),
            Some(Zone::Region(Tz::Europe__Zurich))
        );
        assert_eq!(
            parse_zone("Asia/Tokyo"),
            Some(Zone::Region(Tz::Asia__Tokyo))
        );
        assert_eq!(parse_zone("Etc/UTC"), Some(Zone::Region(Tz::Etc__UTC)));
        assert_eq!(
            parse_zone("Etc/GMT+5"),
            Some(Zone::Region(Tz::Etc__GMTPlus5))
        );
        assert_eq!(parse_zone("GMT0"), Some(Zone::Region(Tz::GMT0)));
        assert_eq!(parse_zone("UCT"), Some(Zone::Region(Tz::UCT)));
        assert_eq!(parse_zone("Universal"), Some(Zone::Region(Tz::Universal)));
    }

    #[test]
    fn unknown_ids() {
        for id in [
            "",
            "Mars/Base",
            "europe/zurich",
            "EUROPE/ZURICH",
            "Europe/Zurich ",
            "UTCX",
            "UTC0",
            "GMTfoo",
            "UTX",
            "X",
            "1",
            "+",
            "-",
        ] {
            assert_eq!(parse_zone(id), None, "{id:?}");
        }
    }

    #[test]
    fn utc_names() {
        for id in ["Z", "UTC", "GMT", "UT"] {
            assert_eq!(parse_zone(id), offset(0), "{id:?}");
        }
    }

    #[test]
    fn offsets() {
        let cases = [
            ("+1", 3600),
            ("-5", -5 * 3600),
            ("+01", 3600),
            ("-05", -5 * 3600),
            ("+01:00", 3600),
            ("-05:30", -(5 * 3600 + 30 * 60)),
            ("+0530", 5 * 3600 + 30 * 60),
            ("+05:30:15", 5 * 3600 + 30 * 60 + 15),
            ("-053015", -(5 * 3600 + 30 * 60 + 15)),
            ("+00:00", 0),
            ("+18", 18 * 3600),
            ("-18:00", -18 * 3600),
            ("+18:00:00", 18 * 3600),
        ];
        for (id, seconds) in cases {
            assert_eq!(parse_zone(id), offset(seconds), "{id:?}");
        }
    }

    #[test]
    fn prefixed_offsets() {
        let cases = [
            ("UTC+1", 3600),
            ("UTC+01:00", 3600),
            ("UTC-0530", -(5 * 3600 + 30 * 60)),
            ("GMT+2", 2 * 3600),
            ("GMT-05:30", -(5 * 3600 + 30 * 60)),
            ("GMT+05:30:15", 5 * 3600 + 30 * 60 + 15),
            ("UT+1", 3600),
            ("UT-09", -9 * 3600),
            ("UT+09:30", 9 * 3600 + 30 * 60),
            ("GMT+0", 0),
        ];
        for (id, seconds) in cases {
            assert_eq!(parse_zone(id), offset(seconds), "{id:?}");
        }
    }

    #[test]
    fn invalid_offsets() {
        for id in [
            "+19",
            "-19:00",
            "+18:01",
            "+18:00:01",
            "+1:00",
            "+01:0",
            "+01-00",
            "+0160",
            "+01:60",
            "+01:00:60",
            "+01:0000",
            "+0100:00",
            "+1a",
            "+a",
            "+0100000",
            "UTC+",
            "GMT-",
            "UT+1:00",
            "UTC+19",
            "UTCZ",
            "+Z",
            "+１",
        ] {
            assert_eq!(parse_zone(id), None, "{id:?}");
        }
    }

    #[test]
    fn utc_day() {
        let day = day_bounds(offset(0).unwrap(), utc("2026-12-23T15:30:00Z"));
        assert_eq!(day.start, naive("2026-12-23T00:00:00"));
        assert_eq!(day.next_start, naive("2026-12-24T00:00:00"));
    }

    #[test]
    fn fixed_offset_day() {
        let day = day_bounds(parse_zone("+01:00").unwrap(), utc("2026-12-23T23:30:00Z"));
        assert_eq!(day.start, naive("2026-12-23T23:00:00"));
        assert_eq!(day.next_start, naive("2026-12-24T23:00:00"));
    }

    #[test]
    fn tokyo_day_starts_the_previous_utc_evening() {
        let zone = parse_zone("Asia/Tokyo").unwrap();

        let day = day_bounds(zone, utc("2026-12-23T15:30:00Z"));
        assert_eq!(day.start, naive("2026-12-23T15:00:00"));
        assert_eq!(day.next_start, naive("2026-12-24T15:00:00"));

        let day = day_bounds(zone, utc("2026-12-23T14:59:59Z"));
        assert_eq!(day.start, naive("2026-12-22T15:00:00"));
        assert_eq!(day.next_start, naive("2026-12-23T15:00:00"));
    }

    #[test]
    fn zurich_days_around_daylight_saving_changes() {
        let zone = parse_zone("Europe/Zurich").unwrap();

        // Clocks go forward at 02:00 on 2026-03-29: a 23-hour day.
        let day = day_bounds(zone, utc("2026-03-29T12:00:00Z"));
        assert_eq!(day.start, naive("2026-03-28T23:00:00"));
        assert_eq!(day.next_start, naive("2026-03-29T22:00:00"));

        // Clocks go back at 03:00 on 2026-10-25: a 25-hour day.
        let day = day_bounds(zone, utc("2026-10-25T12:00:00Z"));
        assert_eq!(day.start, naive("2026-10-24T22:00:00"));
        assert_eq!(day.next_start, naive("2026-10-25T23:00:00"));
    }

    #[test]
    fn missing_midnight_starts_the_day_at_the_end_of_the_gap() {
        // São Paulo skipped 00:00-01:00 on 2018-11-04 (-03:00 to -02:00).
        let zone = parse_zone("America/Sao_Paulo").unwrap();

        let day = day_bounds(zone, utc("2018-11-04T12:00:00Z"));
        assert_eq!(day.start, naive("2018-11-04T03:00:00"));
        assert_eq!(day.next_start, naive("2018-11-05T02:00:00"));

        let day = day_bounds(zone, utc("2018-11-03T12:00:00Z"));
        assert_eq!(day.next_start, naive("2018-11-04T03:00:00"));
    }
}
