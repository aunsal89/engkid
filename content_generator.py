import os
import re
import json
import argparse
from google import genai
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configuration
DATA_DIR = "./js/data"
WORDS_FILE = os.path.join(DATA_DIR, "words.js")
VERBS_FILE = os.path.join(DATA_DIR, "verbs.js")
STORIES_FILE = os.path.join(DATA_DIR, "stories.js")

# Setup Gemini Client
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("❌ Error: GEMINI_API_KEY not found in .env file.")
    exit(1)

client = genai.Client(api_key=api_key)
MODEL_ID = "gemini-2.5-flash"

def get_existing_keys(file_path, pattern):
    """Extracts a short list of existing keys (titles or words) to avoid duplicates."""
    if not os.path.exists(file_path):
        return []
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()
    return re.findall(pattern, content)

def update_js_file(file_path, export_name, new_data):
    """Appends new items to the JS array export."""
    if not new_data:
        return
    
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read().strip()

    # Find the start of the array and the very last closing bracket
    # We look for 'export const name = [' and then find the last ']'
    start_pattern = rf'export const {export_name}\s*=\s*\['
    start_match = re.search(start_pattern, content)
    
    if not start_match:
        print(f"❌ Error: Could not find export array '{export_name}' in {file_path}")
        return

    # Find the last closing bracket in the entire content
    last_bracket_idx = content.rfind(']')
    if last_bracket_idx == -1:
        print(f"❌ Error: Could not find closing bracket for '{export_name}' in {file_path}")
        return

    # Prepare new content
    new_items_formatted = []
    for item in new_data:
        item_js = json.dumps(item, ensure_ascii=False, indent=4)
        new_items_formatted.append(item_js)

    # Check if we need a leading comma (if the array is not empty)
    array_inner = content[start_match.end():last_bracket_idx].strip()
    prefix = ",\n    " if array_inner else "\n    "
    
    new_content_to_add = prefix + ",\n    ".join(new_items_formatted)
    
    # Reconstruct the file
    updated_content = content[:last_bracket_idx] + new_content_to_add + "\n" + content[last_bracket_idx:]
    
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(updated_content)
    print(f"✅ Successfully added {len(new_data)} items to {file_path}")

def generate_content(prompt):
    """Calls Gemini API and parses JSON response."""
    try:
        response = client.models.generate_content(
            model=MODEL_ID,
            contents=prompt + "\n\nReturn ONLY raw JSON. No markdown blocks, no '```json' tags."
        )
        text = response.text.strip()
        # Clean up any potential markdown formatting
        if text.startswith("```"):
            text = re.sub(r'^```(?:json)?\s*', '', text)
            text = re.sub(r'\s*```$', '', text)
        return json.loads(text)
    except Exception as e:
        print(f"❌ Gemini Error: {e}")
        return None

def main():
    parser = argparse.ArgumentParser(description="EngKid Pro Content Generator via Gemini AI")
    parser.add_argument("--word", type=int, default=0, help="Number of words to generate")
    parser.add_argument("--verb", type=int, default=0, help="Number of verbs to generate")
    parser.add_argument("--story", type=int, default=0, help="Number of stories to generate")
    args = parser.parse_args()

    if args.word == 0 and args.verb == 0 and args.story == 0:
        print("ℹ️ No counts provided. Use --word, --verb, or --story flags.")
        return

    # 1. GENERATE WORDS
    if args.word > 0:
        existing = get_existing_keys(WORDS_FILE, r'en:\s*"([^"]+)"') + get_existing_keys(WORDS_FILE, r'"en":\s*"([^"]+)"')
        short_list = ", ".join(existing[-20:]) # Only send last 20 to save tokens
        prompt = f"""
        Generate {args.word} new vocabulary words for 8-10 year old kids learning English.
        Existing words (DO NOT DUPLICATE): {short_list}
        
        Format as a JSON array of objects:
        {{ "en": "Word", "tr": "Turkish translation", "cat": "category", "emoji": "emoji", "difficulty": 1-3, "options": ["Option1", "Option2", "Option3"] }}
        Categories: space, nature, routine, animals, food, ocean, school.
        Difficulty: 1 (easy), 2 (medium), 3 (hard).
        'options' must include the correct Turkish translation and two distractors.
        """
        data = generate_content(prompt)
        if data: update_js_file(WORDS_FILE, "words", data)

    # 2. GENERATE VERBS
    if args.verb > 0:
        existing = get_existing_keys(VERBS_FILE, r'en:\s*"([^"]+)"') + get_existing_keys(VERBS_FILE, r'"en":\s*"([^"]+)"')
        short_list = ", ".join(existing)
        prompt = f"""
        Generate {args.verb} new verbs for 8-10 year old kids learning English.
        Existing verbs: {short_list}
        
        Format as a JSON array of objects:
        {{
            "en": "Verb", "tr": "Turkish", "emoji": "emoji", "difficulty": 1-3,
            "present": {{ "base": "verb", "s": "verbs", "tr": "turkish present" }},
            "past": {{ "base": "past form", "tr": "turkish past" }},
            "continuous": {{ "base": "verbing", "tr": "turkish continuous" }},
            "examples": [ {{ "en": "Example sentence.", "tr": "Turkish translation." }} ]
        }}
        """
        data = generate_content(prompt)
        if data: update_js_file(VERBS_FILE, "verbs", data)

    # 3. GENERATE STORIES
    if args.story > 0:
        existing = get_existing_keys(STORIES_FILE, r'title:\s*"([^"]+)"') + get_existing_keys(STORIES_FILE, r'"title":\s*"([^"]+)"')
        short_list = ", ".join(existing)
        prompt = f"""
        Generate {args.story} short stories (3-5 lines each) for 8-10 year old kids learning English.
        Existing story titles: {short_list}
        
        Format as a JSON array of objects:
        {{
            "title": "Story Title", "emoji": "emoji", "difficulty": 1-3,
            "lines": [ {{ "en": "English sentence", "tr": "Turkish translation" }} ]
        }}
        """
        data = generate_content(prompt)
        if data: update_js_file(STORIES_FILE, "stories", data)

if __name__ == "__main__":
    main()
