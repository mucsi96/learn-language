use std::time::Duration;

use serde::Deserialize;
use url::form_urlencoded;

use super::{AiClient, AiError, Endpoint};
use crate::provider_billing::BillingProvider;

/// How long each page of the list may take: a learner is waiting for it.
const TIMEOUT: Duration = Duration::from_secs(10);

/// A voice of the owner's ElevenLabs account.
pub struct AccountVoice {
    pub id: String,
    pub name: Option<String>,
    /// ElevenLabs' own word, such as `premade` or `cloned`.
    pub category: Option<String>,
    /// The codes of the languages it speaks, such as `de`: those ElevenLabs
    /// has verified and the one it is labelled with, so one can be there twice.
    pub languages: Vec<String>,
}

/// One page of ElevenLabs' list of voices.
#[derive(Deserialize)]
struct Page {
    voices: Vec<ListedVoice>,
    has_more: bool,
    next_page_token: Option<String>,
}

#[derive(Deserialize)]
struct ListedVoice {
    voice_id: String,
    name: Option<String>,
    category: Option<String>,
    labels: Option<Labels>,
    verified_languages: Option<Vec<VerifiedLanguage>>,
}

#[derive(Deserialize)]
struct Labels {
    language: Option<String>,
}

#[derive(Deserialize)]
struct VerifiedLanguage {
    language: String,
}

impl From<ListedVoice> for AccountVoice {
    fn from(voice: ListedVoice) -> Self {
        let verified = voice.verified_languages.into_iter().flatten();
        let labelled = voice.labels.and_then(|labels| labels.language);
        Self {
            id: voice.voice_id,
            name: voice.name,
            category: voice.category,
            languages: verified
                .map(|verified| verified.language)
                .chain(labelled)
                .collect(),
        }
    }
}

impl AiClient {
    /// Every voice of the ElevenLabs account, in the order ElevenLabs lists them.
    pub(crate) async fn voices(&self) -> Result<Vec<AccountVoice>, AiError> {
        let mut voices = Vec::new();
        let mut page_token = None;
        loop {
            let page = self.voices_page(page_token.as_deref()).await?;
            voices.extend(page.voices.into_iter().map(AccountVoice::from));
            page_token = page.next_page_token.filter(|_| page.has_more);
            if page_token.is_none() {
                return Ok(voices);
            }
        }
    }

    /// The page `token` stands for, or the first one.
    async fn voices_page(&self, token: Option<&str>) -> Result<Page, AiError> {
        let Endpoint { base_url, api_key } = &self.endpoints.elevenlabs;
        // 100 is the most ElevenLabs lists at a time. Counting all voices would
        // only slow it down.
        let query = form_urlencoded::Serializer::new(String::new())
            .append_pair("page_size", "100")
            .append_pair("include_total_count", "false")
            .extend_pairs(token.map(|token| ("next_page_token", token)))
            .finish();
        let answer = self
            .http
            .get(format!("{base_url}/v2/voices?{query}"))
            .header("xi-api-key", api_key)
            .timeout(TIMEOUT)
            .send()
            .await?;
        let answer = self
            .accepted(Some(BillingProvider::ElevenLabs), answer)
            .await?;
        Ok(answer.json().await?)
    }
}
