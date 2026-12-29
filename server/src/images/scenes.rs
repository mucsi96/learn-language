//! The scenes that pictures of a sentence show: what the chat model is asked,
//! and what counts as an answer.

use std::collections::HashSet;

use serde::Deserialize;
use serde_json::json;

use crate::chat_answers::Question;

/// Asks for `count` scenes that show what the German `sentence` means.
pub fn question(sentence: &str, count: usize) -> Question {
    let prompt = format!(
        "A learner of German remembers a sentence by pictures of what it means.\n\
         Describe scenes for such pictures. Number of scenes: {count}.\n\
         Each scene shows the meaning of the whole sentence in a concrete, everyday situation, \
         described in English in one or two sentences.\n\
         All scenes are clearly different from each other.\n\
         No scene contains writing, such as signs, labels, books or screens with text.\n\
         \n\
         German sentence: \"{sentence}\""
    );
    let schema = json!({
        "type": "object",
        "properties": {
            "scenes": { "type": "array", "items": { "type": "string" } },
        },
        "required": ["scenes"],
        "additionalProperties": false,
    });
    Question { prompt, schema }
}

#[derive(Deserialize)]
struct Answer {
    scenes: Vec<String>,
}

/// The scenes in the answered `text`, without surrounding spaces. `None` when
/// it is not a list of scenes.
pub fn read_scenes(text: &str) -> Option<Vec<String>> {
    let answer: Answer = serde_json::from_str(text).ok()?;
    let scenes = answer
        .scenes
        .iter()
        .map(|scene| scene.trim().to_owned())
        .collect();
    Some(scenes)
}

/// The scenes if pictures can be drawn from them: exactly `count`, none of them
/// empty and no two the same but for case.
pub fn check_scenes(scenes: Vec<String>, count: usize) -> Result<Vec<String>, &'static str> {
    let different: HashSet<String> = scenes.iter().map(|scene| scene.to_lowercase()).collect();
    if scenes.len() != count {
        Err("the answer has too few or too many scenes")
    } else if scenes.iter().any(String::is_empty) {
        Err("the answer has an empty scene")
    } else if different.len() != count {
        Err("the answer has the same scene twice")
    } else {
        Ok(scenes)
    }
}
