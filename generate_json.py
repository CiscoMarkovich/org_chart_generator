import pandas as pd
import json
import os
import difflib
from PIL import Image, ImageOps
import math

def clean_string(s):
    if pd.isna(s):
        return ""
    return str(s).strip()

def process_data():
    excel_file = "OrgChart.xlsx"
    photos_dir = "Photos"
    thumbnails_dir = os.path.join(photos_dir, "thumbnails")
    
    if not os.path.exists(thumbnails_dir):
        os.makedirs(thumbnails_dir)

    print(f"Reading {excel_file}...")
    df = pd.read_excel(excel_file)
    
    # We will attempt to find columns flexibly.
    col_map = {}
    lower_cols = {c.lower().strip(): c for c in df.columns}
    
    # Target fields mapping
    targets = {
        "name": ["name", "employee name", "worker"],
        "reportsTo": ["reports to", "manager", "reports_to", "reports-to"],
        "location": ["location", "city", "country", "work location"],
        "notes": ["notes", "description", "details"],
        "title": ["title", "job title", "role"],
        "email": ["email", "email address", "work email", "corporate email", "mail", "e-mail"]
    }
    
    for key, possible_names in targets.items():
        found = False
        for pn in possible_names:
            if pn in lower_cols:
                col_map[key] = lower_cols[pn]
                found = True
                break
        if not found:
            # Fallback - just see if there's any partial match
            for c in lower_cols:
                if any(pn in c for pn in possible_names):
                    col_map[key] = lower_cols[c]
                    found = True
                    break

    print("Found columns:", col_map)
    
    # Load all photo basenames
    available_photos = []
    if os.path.exists(photos_dir):
        for f in os.listdir(photos_dir):
            if f.lower().endswith(('.png', '.jpg', '.jpeg', '.gif')):
                available_photos.append(f)
                
    photo_names_lower = {os.path.splitext(f)[0].lower(): f for f in available_photos}
    
    employees = []
    errors = []
    
    # Extract data into a simpler list of dicts
    all_names = []
    raw_data = []
    for _, row in df.iterrows():
        emp = {}
        for key, col in col_map.items():
            emp[key] = clean_string(row.get(col, ""))
        # Only add if it has a name
        if len(emp.get("name", "")) > 0:
            raw_data.append(emp)
            all_names.append(emp["name"])

    all_names_lower = {n.lower(): n for n in all_names}

    # Process each employee
    for emp in raw_data:
        name = emp["name"]
        reports_to = emp.get("reportsTo", "")
        
        # 1. Resolve photo
        photo_url = None
        n_lower = name.lower()
        matched_photo = None
        
        if n_lower in photo_names_lower:
            matched_photo = photo_names_lower[n_lower]
        # removing fuzzy matching 
        #else:
        #    # Try fuzzy match against photo file names
        #    matches = difflib.get_close_matches(n_lower, list(photo_names_lower.keys()), n=1, cutoff=0.7)
        #    if matches:
        #        matched_photo = photo_names_lower[matches[0]]
        #        if matches[0] != n_lower:
        #            errors.append(f"Photo fuzzy matched '{matched_photo}' to employee '{name}'.")
                    
        if matched_photo:
            src_path = os.path.join(photos_dir, matched_photo)
            thumb_name = matched_photo
            thumb_path = os.path.join(thumbnails_dir, thumb_name)
            
            # Generate thumbnail if it doesn't exist
            if not os.path.exists(thumb_path):
                try:
                    with Image.open(src_path) as img:
                        # fit to 150x150, cropping center
                        thumb = ImageOps.fit(img, (150, 150), Image.Resampling.LANCZOS)
                        thumb.save(thumb_path, optimize=True, quality=85)
                except Exception as e:
                    errors.append(f"Failed to generate thumbnail for {matched_photo}: {e}")
            photo_url = f"Photos/thumbnails/{thumb_name}"
            
        emp["photoUrl"] = photo_url
        
        # 2. Resolve "reports to" fuzziness
        if reports_to:
            r_lower = reports_to.lower()
            if r_lower not in all_names_lower:
                matches = difflib.get_close_matches(r_lower, list(all_names_lower.keys()), n=1, cutoff=0.6)
                if matches:
                    corrected = all_names_lower[matches[0]]
                    errors.append(f"Reports-to for '{name}' was '{reports_to}', automatically corrected to '{corrected}'.")
                    emp["reportsTo"] = corrected
                else:
                    errors.append(f"Reports-to for '{name}' was '{reports_to}', could not find a match! Broken link.")
            else:
                emp["reportsTo"] = all_names_lower[r_lower]
                
        # 3. ✅ NEW: Validate and normalise email
        
        email = emp.get("email", "")
        if email:
            if "@" not in email or "." not in email.split("@")[-1]:
                errors.append(
                    f"Invalid email format for '{name}': '{email}'. Field will be cleared."
                )
                emp["email"] = ""
            else:
                emp["email"] = email.lower().strip()
        else:
            emp["email"] = ""
         
        
        employees.append(emp)

    output = {
        "employees": employees,
        "errors": errors
    }
    
    out_file = "org_data.json"
    
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)
        
    print(f"Generated {out_file} with {len(employees)} employees and {len(errors)} warnings/errors.")
    print(f"if errors then it is {errors}")
if __name__ == "__main__":
    process_data()
