use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::OnceLock;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Question {
    pub id: String,
    pub subject: String,
    pub skill: String,
    pub difficulty: String,
    pub lang: String,
    #[serde(default)]
    pub passage: Option<String>,
    #[serde(default)]
    pub code: Option<String>,
    #[serde(rename = "codeLang", default)]
    pub code_lang: Option<String>,
    pub prompt: String,
    pub choices: Vec<String>,
    pub answer: usize,
    pub explanation: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Skill {
    pub id: String,
    pub label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Subject {
    pub id: String,
    pub title: String,
    pub short: String,
    pub tracks: Vec<String>,
    #[serde(rename = "givenIn")]
    pub given_in: String,
    pub scope: String,
    pub skills: Vec<Skill>,
    #[serde(rename = "coverageBasis")]
    pub coverage_basis: String,
    #[serde(rename = "sourceIds")]
    pub source_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Track {
    pub id: String,
    pub slug: String,
    pub name: String,
    pub short: String,
    pub body: String,
    pub summary: String,
    pub subjects: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TaxonomyData {
    pub subjects: Vec<Subject>,
    pub tracks: Vec<Track>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct LessonTable {
    pub head: Vec<String>,
    pub rows: Vec<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct LessonSection {
    pub heading: String,
    #[serde(default)]
    pub paragraphs: Vec<String>,
    #[serde(default)]
    pub points: Vec<String>,
    #[serde(default)]
    pub table: Option<LessonTable>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct WorkedExample {
    pub problem: String,
    pub steps: Vec<String>,
    pub answer: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Lesson {
    pub subject: String,
    pub summary: String,
    pub sections: Vec<LessonSection>,
    pub examples: Vec<WorkedExample>,
    pub pitfalls: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Source {
    pub id: String,
    pub title: String,
    pub publisher: String,
    pub url: String,
    pub kind: String,
    #[serde(rename = "documentDate")]
    pub document_date: String,
    #[serde(rename = "lastChecked")]
    pub last_checked: String,
    pub note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CseLevelFormat {
    pub track: String,
    pub level: String,
    #[serde(rename = "testProper")]
    pub test_proper: usize,
    pub edq: usize,
    pub total: usize,
    #[serde(rename = "timeLimit")]
    pub time_limit: String,
    #[serde(rename = "timeLimitMinutes")]
    pub time_limit_minutes: usize,
    pub eligibility: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CseFormat {
    pub levels: Vec<CseLevelFormat>,
    pub passing: String,
    #[serde(rename = "edqNote")]
    pub edq_note: String,
    #[serde(rename = "conversionNote")]
    pub conversion_note: String,
    #[serde(rename = "sourceIds")]
    pub source_ids: Vec<String>,
}

impl CseFormat {
    pub fn level(&self, track: &str) -> Option<&CseLevelFormat> {
        self.levels.iter().find(|l| l.track == track)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SourcesData {
    #[serde(rename = "lastVerified")]
    pub last_verified: String,
    pub sources: Vec<Source>,
    #[serde(rename = "cseFormat")]
    pub cse_format: CseFormat,
    #[serde(rename = "dictFacts")]
    pub dict_facts: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct RubricRow {
    pub criterion: String,
    pub points: usize,
    #[serde(rename = "lookFor")]
    pub look_for: String,
    #[serde(default)]
    pub skills: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct HandsOnArea {
    pub id: String,
    pub no: usize,
    pub title: String,
    #[serde(rename = "subSkills")]
    pub sub_skills: Vec<String>,
    #[serde(rename = "inFaq2023")]
    pub in_faq_2023: bool,
    #[serde(rename = "subSkillsOurs", default)]
    pub sub_skills_ours: Option<bool>,
    pub summary: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct HandsOnTask {
    pub id: String,
    pub area: Option<String>,
    pub title: String,
    #[serde(default)]
    pub covers: serde_json::Value,
    pub difficulty: String,
    pub minutes: usize,
    pub scenario: String,
    pub requirements: Vec<String>,
    #[serde(rename = "inputSpec", default)]
    pub input_spec: serde_json::Value,
    #[serde(rename = "outputSpec", default)]
    pub output_spec: serde_json::Value,
    #[serde(rename = "edgeCases", default)]
    pub edge_cases: Vec<String>,
    pub rubric: Vec<RubricRow>,
    #[serde(rename = "selfChecks", default)]
    pub self_checks: Vec<String>,
    #[serde(default)]
    pub outline: serde_json::Value,
    #[serde(default)]
    pub hints: Vec<String>,
    #[serde(default)]
    pub notes: serde_json::Value,
    #[serde(default)]
    pub database: Option<HandsOnDatabase>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct HandsOnDatabase {
    pub engine: String,
    #[serde(default)]
    pub notes: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct HandsOnFile {
    pub name: String,
    pub content: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HandsOnData {
    #[serde(rename = "coverageNote")]
    pub coverage_note: String,
    #[serde(rename = "languageNote")]
    pub language_note: String,
    pub areas: Vec<HandsOnArea>,
    pub tasks: Vec<HandsOnTask>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HandsOnSolution {
    #[serde(default)]
    pub java: Option<String>,
    #[serde(default)]
    pub csharp: Option<String>,
    #[serde(default)]
    pub python: Option<String>,
    #[serde(default)]
    pub javascript: Option<String>,
    #[serde(default)]
    pub note: Option<String>,
    #[serde(default)]
    pub files: Option<HashMap<String, String>>,
    #[serde(default)]
    pub stdin: Option<String>,
    #[serde(rename = "sampleInput", default)]
    pub sample_input: String,
    #[serde(rename = "sampleOutput", default)]
    pub sample_output: String,
    #[serde(default)]
    pub fixtures: Vec<HandsOnFile>,
    #[serde(rename = "expectedFiles", default)]
    pub expected_files: Vec<HandsOnFile>,
    #[serde(default)]
    pub schema: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct GlossaryTerm {
    pub id: String,
    pub term: String,
    #[serde(rename = "match")]
    pub matches: Vec<String>,
    pub en: String,
    pub fil: String,
    pub area: String,
}

static QUESTIONS: OnceLock<Vec<Question>> = OnceLock::new();
static TAXONOMY: OnceLock<TaxonomyData> = OnceLock::new();
static LESSONS: OnceLock<Vec<Lesson>> = OnceLock::new();
static SOURCES: OnceLock<SourcesData> = OnceLock::new();
static HANDSON: OnceLock<HandsOnData> = OnceLock::new();
static HANDSON_SOLUTIONS: OnceLock<HashMap<String, HandsOnSolution>> = OnceLock::new();
static GLOSSARY: OnceLock<Vec<GlossaryTerm>> = OnceLock::new();
static WHY_WRONG: OnceLock<HashMap<String, HashMap<String, String>>> = OnceLock::new();
static TRANSLATIONS: OnceLock<HashMap<String, String>> = OnceLock::new();

pub fn questions() -> &'static [Question] {
    QUESTIONS.get_or_init(|| serde_json::from_str(include_str!("../../../data/questions.json")).expect("questions.json"))
}

pub fn taxonomy() -> &'static TaxonomyData {
    TAXONOMY.get_or_init(|| serde_json::from_str(include_str!("../../../data/taxonomy.json")).expect("taxonomy.json"))
}

pub fn subjects() -> &'static [Subject] { &taxonomy().subjects }
pub fn tracks() -> &'static [Track] { &taxonomy().tracks }

pub fn get_subject(id: &str) -> Option<&'static Subject> {
    subjects().iter().find(|s| s.id == id)
}

pub fn get_track(id: &str) -> Option<&'static Track> {
    tracks().iter().find(|t| t.id == id)
}

pub fn track_by_slug(slug: &str) -> Option<&'static Track> {
    tracks().iter().find(|t| t.slug == slug)
}

pub fn lessons() -> &'static [Lesson] {
    LESSONS.get_or_init(|| serde_json::from_str(include_str!("../../../data/lessons.json")).expect("lessons.json"))
}

pub fn lesson_for(subject: &str) -> Option<&'static Lesson> {
    lessons().iter().find(|l| l.subject == subject)
}

pub fn sources_data() -> &'static SourcesData {
    SOURCES.get_or_init(|| serde_json::from_str(include_str!("../../../data/sources.json")).expect("sources.json"))
}

pub fn source_by_id(id: &str) -> Option<&'static Source> {
    sources_data().sources.iter().find(|s| s.id == id)
}

pub fn handson_data() -> &'static HandsOnData {
    HANDSON.get_or_init(|| serde_json::from_str(include_str!("../../../data/handson.json")).expect("handson.json"))
}

pub fn handson_solutions() -> &'static HashMap<String, HandsOnSolution> {
    HANDSON_SOLUTIONS.get_or_init(|| serde_json::from_str(include_str!("../../../data/handson-solutions.json")).expect("handson-solutions.json"))
}

pub fn glossary() -> &'static [GlossaryTerm] {
    GLOSSARY.get_or_init(|| serde_json::from_str(include_str!("../../../data/glossary.json")).expect("glossary.json"))
}

pub fn glossary_by_id(id: &str) -> Option<&'static GlossaryTerm> {
    glossary().iter().find(|g| g.id == id)
}

pub fn why_wrong() -> &'static HashMap<String, HashMap<String, String>> {
    WHY_WRONG.get_or_init(|| serde_json::from_str(include_str!("../../../data/why-wrong.json")).expect("why-wrong.json"))
}

pub fn wrong_note(q: &Question, choice_idx: usize) -> Option<&'static str> {
    let text = q.choices.get(choice_idx)?;
    why_wrong().get(&q.id)?.get(text).map(|s| s.as_str())
}

pub fn translations() -> &'static HashMap<String, String> {
    TRANSLATIONS.get_or_init(|| serde_json::from_str(include_str!("../../../data/translations.json")).expect("translations.json"))
}

pub fn translate<'a>(text: &'a str, lang: &str) -> &'a str {
    if lang == "fil" {
        if let Some(fil) = translations().get(text) {
            return fil.as_str();
        }
    }
    text
}

pub fn spec_no(task_id: &str) -> String {
    let idx = handson_data().tasks.iter().position(|t| t.id == task_id).unwrap_or(0);
    format!("HO-{:02}", idx + 1)
}
