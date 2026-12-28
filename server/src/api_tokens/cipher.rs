use aes_gcm::aead::{Aead, Generate};
use aes_gcm::{Aes256Gcm, KeyInit, Nonce};
use base64::prelude::{BASE64_STANDARD, Engine};
use sha2::{Digest, Sha256};

/// Protects API tokens before they are stored, so that the stored data alone
/// does not reveal them.
#[derive(Clone)]
pub struct TokenCipher(Aes256Gcm);

impl TokenCipher {
    /// Hashes `secret` to get a key of the length AES-256 needs, so the secret
    /// can be any random text.
    pub fn new(secret: &str) -> Self {
        Self(Aes256Gcm::new(&Sha256::digest(secret)))
    }

    /// `token` encrypted with AES-256-GCM: the Base64 of a random 12-byte
    /// nonce followed by the ciphertext and its tag.
    pub fn encrypt(&self, token: &str) -> Result<String, aes_gcm::Error> {
        let nonce = Nonce::generate();
        let ciphertext = self.0.encrypt(&nonce, token.as_bytes())?;
        Ok(BASE64_STANDARD.encode([nonce.as_slice(), &ciphertext].concat()))
    }
}
