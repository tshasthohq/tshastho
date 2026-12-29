type Sec = { key: string; title: string; normal: string; options: { label: string; text: string }[]; sex?: "M" | "F" };
export type Tpl = { modality: string; name: string; sections: Sec[] };
const s = (key: string, title: string, normal: string, options: [string, string][] = [], sex?: "M" | "F"): Sec => ({
  key, title, normal, options: options.map(([label, text]) => ({ label, text })), ...(sex ? { sex } : {}),
});
const kid = (side: string, S: string) => s(side, `${S} kidney`,
  `${S} kidney measures [__] x [__] mm. Normal in size, shape and position with preserved corticomedullary differentiation. No calculus, hydronephrosis or mass.`,
  [["Calculus", `A hyperechoic calculus measuring [__] mm is seen in the ${S.toLowerCase()} kidney with posterior acoustic shadowing. No hydronephrosis.`],
   ["Hydronephrosis", `${S} kidney shows [__] hydronephrosis.`],
   ["Cyst", `A simple cortical cyst measuring [__] mm is seen in the ${S.toLowerCase()} kidney.`]]);

export const TPL_SEED: Tpl[] = [
  { modality: "USG", name: "USG Whole Abdomen", sections: [
    s("liv", "Liver", "Liver is normal in size, shape and echotexture. No focal lesion is seen. Intrahepatic biliary radicles and portal vein are normal.", [
      ["Fatty I", "Liver is mildly enlarged with diffusely increased echotexture, suggestive of fatty liver (grade I). No focal lesion."],
      ["Fatty II", "Liver is enlarged with moderately increased echogenicity and blurring of the vessel margins, suggestive of fatty liver (grade II). No focal lesion."],
      ["Fatty III", "Liver is enlarged with markedly increased echogenicity and poor posterior beam penetration, suggestive of fatty liver (grade III)."],
      ["Hepatomegaly", "Liver is enlarged (span [__] mm) with normal echotexture. No focal lesion."],
      ["Focal lesion", "A [__] lesion measuring [__] x [__] mm is seen in segment [__] of the liver."]]),
    s("gb", "Gall bladder", "Gall bladder is normal in size with normal wall thickness. No calculus or mass lesion within.", [
      ["Gall stone", "Gall bladder contains [__] calculus/calculi, largest measuring [__] mm, with posterior acoustic shadowing."],
      ["Sludge", "Gall bladder contains echogenic biliary sludge. No definite calculus."],
      ["Post-cholecystectomy", "Gall bladder is not seen (post-cholecystectomy status)."],
      ["Wall thickening", "Gall bladder wall is thickened ([__] mm)."]]),
    s("cbd", "CBD", "Common bile duct is normal in caliber ([__] mm). No intraluminal calculus.", [["Dilated", "Common bile duct is dilated, measuring [__] mm."]]),
    s("pan", "Pancreas", "Pancreas is normal in size and echotexture. No focal lesion. Pancreatic duct is not dilated.", [["Not visualised", "Pancreas is not well visualised due to overlying bowel gas."]]),
    s("spl", "Spleen", "Spleen is normal in size and echotexture. No focal lesion.", [["Splenomegaly", "Spleen is enlarged (long axis [__] mm) with homogeneous echotexture."]]),
    kid("rk", "Right"), kid("lk", "Left"),
    s("bl", "Urinary bladder", "Urinary bladder is adequately distended with normal wall thickness. No calculus or mass lesion. Post-void residual urine: [__] ml.", [
      ["Calculus", "A calculus measuring [__] mm is seen within the urinary bladder."], ["Wall thickening", "Urinary bladder wall is thickened ([__] mm)."]]),
    s("pro", "Prostate", "Prostate is normal in size (volume [__] cc), shape and echotexture.", [
      ["BPH", "Prostate is enlarged (volume [__] cc), suggestive of benign prostatic hyperplasia."]], "M"),
    s("ut", "Uterus", "Uterus is anteverted and normal in size ([__] x [__] x [__] mm) with homogeneous myometrial echotexture. Endometrial thickness is [__] mm.", [
      ["Fibroid", "A well-defined hypoechoic lesion measuring [__] x [__] mm is seen in the [__] wall of the uterus, suggestive of fibroid."]], "F"),
    s("ov", "Ovaries", "Both ovaries are normal in size and echotexture. No adnexal mass is seen.", [
      ["Ovarian cyst", "A cyst measuring [__] x [__] mm is seen in the [__] ovary."]], "F"),
    s("asc", "Free fluid", "No free fluid is seen in the peritoneal cavity.", [["Ascites", "Free fluid is seen in the peritoneal cavity (ascites)."]]),
  ] },
  { modality: "USG", name: "USG KUB + Prostate", sections: [
    kid("rk", "Right"), kid("lk", "Left"),
    s("ur", "Ureters", "Both ureters are not dilated. No ureteric calculus is seen.", [["Ureteric stone", "A calculus measuring [__] mm is seen in the [__] ureter with proximal dilatation."]]),
    s("bl", "Urinary bladder", "Urinary bladder is adequately distended with normal wall thickness. No calculus or mass lesion. Post-void residual urine: [__] ml."),
    s("pro", "Prostate", "Prostate is normal in size (volume [__] cc), shape and echotexture.", [["BPH", "Prostate is enlarged (volume [__] cc), suggestive of benign prostatic hyperplasia."]], "M"),
  ] },
  { modality: "USG", name: "USG Pelvis (Female)", sections: [
    s("ut", "Uterus", "Uterus is anteverted and normal in size ([__] x [__] x [__] mm) with homogeneous myometrial echotexture.", [
      ["Fibroid", "A well-defined hypoechoic lesion measuring [__] x [__] mm is seen in the [__] wall of the uterus, suggestive of fibroid."]], "F"),
    s("et", "Endometrium", "Endometrial thickness is [__] mm. No intrauterine collection.", [], "F"),
    s("ov", "Ovaries", "Both ovaries are normal in size and echotexture. No adnexal mass is seen.", [["Ovarian cyst", "A cyst measuring [__] x [__] mm is seen in the [__] ovary."]], "F"),
    s("pod", "Pouch of Douglas", "No free fluid in the pouch of Douglas.", [["Free fluid", "A small amount of free fluid is seen in the pouch of Douglas."]]),
  ] },
  { modality: "USG", name: "USG Obstetric (2nd/3rd trimester)", sections: [
    s("pres", "Presentation", "Single live intrauterine fetus in [__] presentation. Fetal heart rate [__] bpm."),
    s("bio", "Biometry", "BPD [__] mm, HC [__] mm, AC [__] mm, FL [__] mm. Gestational age by USG: [__] weeks [__] days. Estimated fetal weight [__] g. EDD by USG: [__]."),
    s("pla", "Placenta", "Placenta is [__] in position, grade [__]. No retroplacental collection.", [["Low lying", "Placenta is low lying, [__] mm from the internal os."]]),
    s("liq", "Liquor", "Liquor is adequate (AFI [__] cm).", [["Oligohydramnios", "Liquor is reduced (AFI [__] cm), suggestive of oligohydramnios."], ["Polyhydramnios", "Liquor is increased (AFI [__] cm), suggestive of polyhydramnios."]]),
    s("cx", "Cervix", "Cervical length is [__] mm. Internal os is closed."),
  ] },
  { modality: "XRAY", name: "X-ray Chest PA", sections: [
    s("lung", "Lungs", "Both lung fields are clear.", [["Consolidation", "Homogeneous opacity is seen in the [__] zone, suggestive of consolidation."], ["Effusion", "Blunting of the [__] costophrenic angle with meniscus sign, suggestive of pleural effusion."]]),
    s("heart", "Heart", "Cardiac size is normal (CTR [__]).", [["Cardiomegaly", "Cardiomegaly is present (CTR [__])."]]),
    s("cp", "Costophrenic angles", "Both costophrenic angles are sharp."),
    s("med", "Hila and mediastinum", "Hila and mediastinum are normal."),
    s("bone", "Bony thorax", "Bony thorax is intact."),
  ] },
  { modality: "ECHO", name: "Echocardiogram", sections: [
    s("lv", "LV function", "LV systolic function is normal (EF [__]%). No regional wall motion abnormality.", [["Reduced EF", "LV systolic function is reduced (EF [__]%)."]]),
    s("ch", "Chambers", "Normal cardiac chamber dimensions. LVIDd [__] mm, LVIDs [__] mm, LA [__] mm."),
    s("val", "Valves", "Valves are structurally normal with no significant stenosis or regurgitation.", [["MR", "Mitral regurgitation, [__] grade."], ["AR", "Aortic regurgitation, [__] grade."]]),
    s("per", "Pericardium", "No pericardial effusion. No intracardiac thrombus or vegetation."),
  ] },
  { modality: "CT", name: "CT Brain (Plain)", sections: [
    s("br", "Brain", "No intracranial haemorrhage, mass lesion or midline shift. Grey-white matter differentiation is preserved.", [["Infarct", "A hypodense area is seen in the [__] region, suggestive of infarct."], ["Haemorrhage", "A hyperdense collection is seen in the [__], suggestive of haemorrhage."]]),
    s("vent", "Ventricles", "Ventricles and sulci are normal. Basal cisterns are patent."),
    s("bone", "Bones", "Bony calvarium is intact."),
  ] },
  // Drive report library (1,667 files, checked 2026-12-21) theke category onujayi
  // de-identified normal template. Kono patient-er nam/date copy kora hoyni.
  // Egulo starting text — reporting doctor edit kore verify korben.
  { modality: "USG", name: "USG Whole Abdomen (Child)", sections: [
    s("liv", "Liver", "Liver is normal in size and echotexture for age. No focal lesion is seen.", [["Hepatomegaly", "Liver is enlarged (span [__] mm) with normal echotexture."]]),
    s("gb", "Gall bladder", "Gall bladder is normal in size with normal wall thickness. No calculus or mass lesion within.", [["Gall stone", "Gall bladder contains calculus/calculi, largest measuring [__] mm."], ["Sludge", "Gall bladder contains echogenic biliary sludge."]]),
    s("spl", "Spleen", "Spleen is normal in size for age and echotexture. No focal lesion.", [["Splenomegaly", "Spleen is enlarged (long axis [__] mm)."]]),
    kid("rk", "Right"), kid("lk", "Left"),
    s("bl", "Urinary bladder", "Urinary bladder is adequately distended with normal wall thickness. No calculus or mass lesion."),
    s("asc", "Free fluid / nodes", "No free fluid or enlarged mesenteric lymph node is seen.", [["Free fluid", "Free fluid is seen in the peritoneal cavity."], ["Nodes", "Multiple enlarged mesenteric lymph nodes are seen, largest [__] x [__] mm."]]),
  ] },
  { modality: "USG", name: "USG Lower Abdomen", sections: [
    kid("rk", "Right"), kid("lk", "Left"),
    s("bl", "Urinary bladder", "Urinary bladder is adequately distended with normal wall thickness. No calculus or mass lesion. Post-void residual urine: [__] ml.", [["Calculus", "A calculus measuring [__] mm is seen within the urinary bladder."], ["Wall thickening", "Urinary bladder wall is thickened ([__] mm)."]]),
    s("pro", "Prostate", "Prostate is normal in size (volume [__] cc), shape and echotexture.", [["BPH", "Prostate is enlarged (volume [__] cc), suggestive of benign prostatic hyperplasia."]], "M"),
    s("ut", "Uterus", "Uterus is anteverted and normal in size ([__] x [__] x [__] mm) with homogeneous myometrial echotexture. Endometrial thickness is [__] mm.", [["Fibroid", "A well-defined hypoechoic lesion measuring [__] x [__] mm is seen in the [__] wall of the uterus, suggestive of fibroid."]], "F"),
    s("ov", "Ovaries", "Both ovaries are normal in size and echotexture. No adnexal mass is seen.", [["Ovarian cyst", "A cyst measuring [__] x [__] mm is seen in the [__] ovary."]], "F"),
    s("pod", "Free fluid", "No free fluid is seen in the pelvis.", [["Free fluid", "Free fluid is seen in the pelvis."]]),
  ] },
  { modality: "USG", name: "USG Hepatobiliary (HBS)", sections: [
    s("liv", "Liver", "Liver is normal in size, shape and echotexture. No focal lesion is seen. Intrahepatic biliary radicles and portal vein are normal.", [
      ["Fatty I", "Liver is mildly enlarged with diffusely increased echotexture, suggestive of fatty liver (grade I). No focal lesion."],
      ["Fatty II", "Liver is enlarged with moderately increased echogenicity and blurring of the vessel margins, suggestive of fatty liver (grade II). No focal lesion."],
      ["Fatty III", "Liver is enlarged with markedly increased echogenicity and poor posterior beam penetration, suggestive of fatty liver (grade III)."]]),
    s("gb", "Gall bladder", "Gall bladder is normal in size with normal wall thickness. No calculus or mass lesion within.", [
      ["Gall stone", "Gall bladder contains [__] calculus/calculi, largest measuring [__] mm, with posterior acoustic shadowing."],
      ["Sludge", "Gall bladder contains echogenic biliary sludge. No definite calculus."],
      ["Post-cholecystectomy", "Gall bladder is not seen (post-cholecystectomy status)."]]),
    s("cbd", "CBD", "Common bile duct is normal in caliber ([__] mm). No intraluminal calculus.", [["Dilated", "Common bile duct is dilated, measuring [__] mm."]]),
    s("pan", "Pancreas", "Pancreas is normal in size and echotexture. No focal lesion. Pancreatic duct is not dilated.", [["Not visualised", "Pancreas is not well visualised due to overlying bowel gas."]]),
    s("spl", "Spleen", "Spleen is normal in size and echotexture. No focal lesion.", [["Splenomegaly", "Spleen is enlarged (long axis [__] mm)."]]),
  ] },
  { modality: "USG", name: "USG Pregnancy (Early)", sections: [
    s("gs", "Gestational sac", "Single intrauterine gestational sac is seen. Mean sac diameter [__] mm.", [["No sac", "No intrauterine gestational sac is seen."], ["Subchorionic bleed", "A subchorionic collection measuring [__] x [__] mm is seen."]], "F"),
    s("emb", "Embryo / fetus", "Embryo/fetus is seen within the sac. Crown-rump length (CRL) [__] mm, corresponding to [__] weeks [__] days.", [["No embryo", "No embryo is seen within the gestational sac at present."]], "F"),
    s("fhr", "Fetal heart", "Fetal cardiac activity is present. Fetal heart rate [__] bpm.", [["No cardiac activity", "No fetal cardiac activity is detected at present."]], "F"),
    s("edd", "EDD", "Estimated date of delivery (EDD) by USG: [__].", [], "F"),
    s("ov", "Ovaries / adnexa", "Both ovaries and adnexa are normal. No adnexal mass is seen.", [["Corpus luteal cyst", "A corpus luteal cyst measuring [__] x [__] mm is seen in the [__] ovary."]], "F"),
    s("pod", "Pouch of Douglas", "No free fluid in the pouch of Douglas.", [["Free fluid", "Free fluid is seen in the pouch of Douglas."]]),
  ] },
  { modality: "USG", name: "USG Pregnancy Profile (Anomaly)", sections: [
    s("pres", "Fetus / presentation", "Single live intrauterine fetus in [__] presentation. Fetal heart rate [__] bpm.", [], "F"),
    s("bio", "Biometry", "BPD [__] mm, HC [__] mm, AC [__] mm, FL [__] mm. Gestational age by USG: [__] weeks [__] days. Estimated fetal weight [__] g. EDD by USG: [__].", [], "F"),
    s("head", "Head / brain", "Skull shape is normal. Lateral ventricles, cerebellum and cisterna magna appear normal. No gross intracranial abnormality is seen.", [["Abnormality", "[__] is seen. Detailed evaluation is advised."]], "F"),
    s("face", "Face / spine", "Face profile and lips appear normal. Spine appears normal in longitudinal and transverse views.", [["Abnormality", "[__] is seen. Detailed evaluation is advised."]], "F"),
    s("thorax", "Thorax / heart", "Thorax is normal. Four-chamber view of the heart is seen with regular rhythm. No pleural effusion.", [["Abnormality", "[__] is seen. Fetal echocardiography is advised."]], "F"),
    s("abd", "Abdomen", "Stomach bubble and urinary bladder are seen. Abdominal wall is intact. Both kidneys appear normal.", [["Abnormality", "[__] is seen. Detailed evaluation is advised."]], "F"),
    s("limb", "Limbs", "All four limbs are seen with normal long bones. No gross limb abnormality is detected.", [], "F"),
    s("pla", "Placenta", "Placenta is [__] in position, grade [__]. No retroplacental collection.", [["Low lying", "Placenta is low lying, [__] mm from the internal os."]], "F"),
    s("liq", "Liquor", "Liquor is adequate (AFI [__] cm).", [["Oligohydramnios", "Liquor is reduced (AFI [__] cm)."], ["Polyhydramnios", "Liquor is increased (AFI [__] cm)."]], "F"),
    s("cx", "Cervix", "Cervical length is [__] mm. Internal os is closed.", [], "F"),
  ] },
  { modality: "USG", name: "USG Twin Pregnancy", sections: [
    s("twin", "Twin / chorionicity", "Twin live intrauterine fetuses are seen. Chorionicity: [__]. Inter-twin membrane is seen.", [], "F"),
    s("fa", "Fetus A", "Fetus A: [__] presentation. Fetal heart rate [__] bpm. BPD [__] mm, HC [__] mm, AC [__] mm, FL [__] mm. Gestational age [__] weeks [__] days. Estimated fetal weight [__] g.", [], "F"),
    s("fb", "Fetus B", "Fetus B: [__] presentation. Fetal heart rate [__] bpm. BPD [__] mm, HC [__] mm, AC [__] mm, FL [__] mm. Gestational age [__] weeks [__] days. Estimated fetal weight [__] g.", [], "F"),
    s("pla", "Placenta", "Placenta is [__] in position, grade [__]. No retroplacental collection.", [["Low lying", "Placenta is low lying, [__] mm from the internal os."]], "F"),
    s("liq", "Liquor", "Liquor is adequate in both sacs.", [["Reduced", "Liquor is reduced in sac [__]."], ["Increased", "Liquor is increased in sac [__]."]], "F"),
    s("cx", "Cervix", "Cervical length is [__] mm. Internal os is closed.", [], "F"),
    s("edd", "EDD", "Estimated date of delivery (EDD) by USG: [__].", [], "F"),
  ] },
  { modality: "USG", name: "USG Retained Products / Postpartum", sections: [
    s("ut", "Uterus", "Uterus is [__] in size ([__] x [__] x [__] mm) with homogeneous myometrial echotexture.", [["Enlarged", "Uterus is enlarged ([__] x [__] x [__] mm)."]], "F"),
    s("cav", "Endometrial cavity", "Endometrial cavity is empty. No retained product of conception is seen.", [
      ["Retained products", "Echogenic material measuring [__] x [__] mm is seen within the endometrial cavity, suggestive of retained product of conception."],
      ["Collection", "A collection measuring [__] x [__] mm is seen within the endometrial cavity."]], "F"),
    s("ov", "Ovaries", "Both ovaries are normal in size and echotexture. No adnexal mass is seen.", [["Ovarian cyst", "A cyst measuring [__] x [__] mm is seen in the [__] ovary."]], "F"),
    s("pod", "Pouch of Douglas", "No free fluid in the pouch of Douglas.", [["Free fluid", "Free fluid is seen in the pouch of Douglas."]]),
  ] },
  { modality: "USG", name: "USG Breast (Bilateral)", sections: [
    s("rb", "Right breast", "Right breast shows normal fibroglandular tissue. No focal mass, cyst or duct dilatation is seen.", [
      ["Mass", "A [__] lesion measuring [__] x [__] mm is seen in the [__] quadrant of the right breast at [__] o'clock position."],
      ["Cyst", "A simple cyst measuring [__] x [__] mm is seen in the right breast."]], "F"),
    s("lb", "Left breast", "Left breast shows normal fibroglandular tissue. No focal mass, cyst or duct dilatation is seen.", [
      ["Mass", "A [__] lesion measuring [__] x [__] mm is seen in the [__] quadrant of the left breast at [__] o'clock position."],
      ["Cyst", "A simple cyst measuring [__] x [__] mm is seen in the left breast."]], "F"),
    s("ax", "Axilla", "No enlarged axillary lymph node is seen on either side.", [["Nodes", "Enlarged lymph node(s) measuring [__] x [__] mm is/are seen in the [__] axilla."]]),
  ] },
  { modality: "USG", name: "USG Thyroid", sections: [
    s("rt", "Right lobe", "Right lobe of thyroid measures [__] x [__] x [__] mm. Normal echotexture. No nodule is seen.", [["Nodule", "A [__] nodule measuring [__] x [__] mm is seen in the right lobe."]]),
    s("lt", "Left lobe", "Left lobe of thyroid measures [__] x [__] x [__] mm. Normal echotexture. No nodule is seen.", [["Nodule", "A [__] nodule measuring [__] x [__] mm is seen in the left lobe."]]),
    s("ist", "Isthmus", "Isthmus is normal in thickness ([__] mm).", [["Thickened", "Isthmus is thickened ([__] mm)."]]),
    s("node", "Cervical nodes", "No enlarged cervical lymph node is seen.", [["Nodes", "Enlarged cervical lymph node(s) measuring [__] x [__] mm is/are seen at level [__]."]]),
  ] },
  { modality: "USG", name: "USG Scrotum / Testis", sections: [
    s("rt", "Right testis", "Right testis measures [__] x [__] x [__] mm. Normal size and homogeneous echotexture. No focal lesion.", [
      ["Mass", "A lesion measuring [__] x [__] mm is seen in the right testis."],
      ["Microlithiasis", "Multiple tiny echogenic foci are seen in the right testis (microlithiasis)."]], "M"),
    s("lt", "Left testis", "Left testis measures [__] x [__] x [__] mm. Normal size and homogeneous echotexture. No focal lesion.", [
      ["Mass", "A lesion measuring [__] x [__] mm is seen in the left testis."],
      ["Microlithiasis", "Multiple tiny echogenic foci are seen in the left testis (microlithiasis)."]], "M"),
    s("epi", "Epididymis", "Both epididymides are normal in size and echotexture.", [["Epididymitis", "[__] epididymis is enlarged and heterogeneous, suggestive of epididymitis."], ["Cyst", "A cyst measuring [__] x [__] mm is seen in the [__] epididymis."]], "M"),
    s("hyd", "Hydrocele / varicocele", "No hydrocele or varicocele is seen.", [["Hydrocele", "[__] hydrocele is seen."], ["Varicocele", "Dilated veins are seen in the [__] spermatic cord (varicocele), largest vein [__] mm."]], "M"),
  ] },
  { modality: "USG", name: "USG Prostate (Transabdominal)", sections: [
    s("pro", "Prostate", "Prostate is normal in size (volume [__] cc), shape and echotexture. No focal lesion.", [
      ["BPH", "Prostate is enlarged (volume [__] cc), suggestive of benign prostatic hyperplasia."],
      ["Median lobe", "Median lobe enlargement is seen protruding into the urinary bladder."]], "M"),
    s("bl", "Urinary bladder", "Urinary bladder is adequately distended with normal wall thickness. No calculus or mass lesion. Post-void residual urine: [__] ml.", [["Wall thickening", "Urinary bladder wall is thickened ([__] mm)."], ["High PVR", "Post-void residual urine is [__] ml (increased)."]]),
    kid("rk", "Right"), kid("lk", "Left"),
  ] },
  { modality: "USG", name: "USG Pylorus (Infant)", sections: [
    s("pyl", "Pylorus", "Pyloric muscle thickness is [__] mm and pyloric channel length is [__] mm. Fluid passes through the pylorus. No hypertrophic pyloric stenosis is seen.", [
      ["HPS", "Pyloric muscle is thickened ([__] mm) with elongated channel ([__] mm), suggestive of hypertrophic pyloric stenosis."]]),
    s("stom", "Stomach", "Stomach is normal. No mass lesion is seen.", [["Distended", "Stomach is distended with retained fluid."]]),
    s("other", "Other", "No free fluid is seen in the abdomen.", [["Free fluid", "Free fluid is seen in the abdomen."]]),
  ] },
  { modality: "USG", name: "USG Soft Tissue / Cellulitis", sections: [
    s("area", "Area examined", "Ultrasonography of [__] region was done.", []),
    s("soft", "Soft tissue", "Subcutaneous soft tissue is normal. No collection or abscess is seen.", [
      ["Cellulitis", "Subcutaneous soft tissue is thickened and oedematous with cobblestone appearance, suggestive of cellulitis. No definite abscess."],
      ["Abscess", "A collection measuring [__] x [__] x [__] mm is seen in the [__], suggestive of abscess."]]),
    s("node", "Regional nodes", "No enlarged regional lymph node is seen.", [["Nodes", "Enlarged regional lymph node(s) measuring [__] x [__] mm is/are seen."]]),
  ] },
  { modality: "OTHER", name: "Doppler Neck / Carotid", sections: [
    s("cca", "Common carotid arteries", "Both common carotid arteries are normal in caliber with normal flow. No plaque or stenosis.", [["Plaque", "Atherosclerotic plaque is seen in the [__] carotid artery causing [__]% stenosis."]]),
    s("ica", "Internal carotid arteries", "Both internal carotid arteries show normal flow pattern. Peak systolic velocity: right [__] cm/s, left [__] cm/s.", [["Stenosis", "Flow velocity is increased in the [__] internal carotid artery (PSV [__] cm/s), suggestive of stenosis."]]),
    s("va", "Vertebral arteries", "Both vertebral arteries show antegrade flow.", [["Reversed flow", "Flow is reversed in the [__] vertebral artery."]]),
    s("ijv", "Internal jugular veins", "Both internal jugular veins are patent and compressible.", [["Thrombosis", "Thrombus is seen in the [__] internal jugular vein."]]),
  ] },
  { modality: "OTHER", name: "Doppler Lower Limb (Venous)", sections: [
    s("deep", "Deep veins", "Common femoral, femoral and popliteal veins are patent and fully compressible with normal phasic flow. No deep vein thrombosis.", [
      ["DVT", "Non-compressible thrombus is seen in the [__] vein, suggestive of deep vein thrombosis."]]),
    s("calf", "Calf veins", "Calf veins are patent. No thrombosis is seen.", [["Calf DVT", "Thrombus is seen in the [__] calf vein."]]),
    s("sup", "Superficial veins", "Great and small saphenous veins are normal in caliber. No reflux is seen.", [["Reflux", "Reflux is seen at the [__] saphenofemoral/saphenopopliteal junction."]]),
  ] },
  { modality: "OTHER", name: "Doppler Lower Limb (Arterial)", sections: [
    s("fem", "Femoral arteries", "Common and superficial femoral arteries show normal triphasic flow. No stenosis.", [["Stenosis", "Focal stenosis is seen in the [__] artery with PSV [__] cm/s."]]),
    s("pop", "Popliteal arteries", "Popliteal arteries show normal triphasic flow.", [["Monophasic", "Flow is monophasic in the [__] popliteal artery."]]),
    s("dist", "Distal arteries", "Anterior tibial, posterior tibial and dorsalis pedis arteries show normal flow.", [["Reduced flow", "Flow is reduced/monophasic in the [__] artery."]]),
    s("plaque", "Plaque", "No significant atherosclerotic plaque is seen.", [["Plaque", "Atherosclerotic plaque is seen in the [__] artery."]]),
  ] },
  { modality: "OTHER", name: "Doppler Scrotum / Testes", sections: [
    s("rt", "Right testis flow", "Right testis shows normal vascularity on colour Doppler. No focal lesion.", [["Absent flow", "No colour flow is seen in the right testis."], ["Increased flow", "Vascularity is increased in the right testis, suggestive of orchitis."]], "M"),
    s("lt", "Left testis flow", "Left testis shows normal vascularity on colour Doppler. No focal lesion.", [["Absent flow", "No colour flow is seen in the left testis."], ["Increased flow", "Vascularity is increased in the left testis, suggestive of orchitis."]], "M"),
    s("epi", "Epididymis", "Both epididymides are normal in size with normal vascularity.", [["Epididymitis", "[__] epididymis is enlarged with increased vascularity, suggestive of epididymitis."]], "M"),
    s("var", "Varicocele", "No varicocele is seen. No reflux on Valsalva.", [["Varicocele", "Dilated veins are seen in the [__] spermatic cord with reflux on Valsalva (varicocele), largest vein [__] mm."]], "M"),
  ] },
  { modality: "OTHER", name: "Doppler Varicose Veins", sections: [
    s("sfj", "Saphenofemoral junction", "Saphenofemoral junction is competent. No reflux is seen.", [["Incompetent", "Saphenofemoral junction is incompetent with reflux on Valsalva."]]),
    s("gsv", "Great saphenous vein", "Great saphenous vein is normal in caliber ([__] mm). No reflux or thrombosis.", [["Dilated / reflux", "Great saphenous vein is dilated ([__] mm) with reflux."], ["Thrombosis", "Thrombus is seen in the great saphenous vein."]]),
    s("spj", "Saphenopopliteal junction", "Saphenopopliteal junction is competent. Small saphenous vein is normal.", [["Incompetent", "Saphenopopliteal junction is incompetent with reflux."]]),
    s("perf", "Perforators", "No incompetent perforator is seen.", [["Perforator", "Incompetent perforator(s) is/are seen at [__]."]]),
    s("deep", "Deep veins", "Deep veins are patent and compressible. No deep vein thrombosis.", [["DVT", "Thrombus is seen in the [__] deep vein."]]),
  ] },
  { modality: "XRAY", name: "X-ray KUB", sections: [
    s("kid", "Kidney shadows", "Both kidney shadows are normal in size and position.", [["Enlarged", "[__] kidney shadow is enlarged."]]),
    s("stone", "Radio-opaque shadow", "No radio-opaque calculus is seen in the renal, ureteric or bladder region.", [["Calculus", "A radio-opaque shadow measuring [__] mm is seen in the [__] region, suggestive of calculus."]]),
    s("bowel", "Bowel gas", "Bowel gas pattern is normal.", [["Excess gas", "Excess bowel gas is seen, obscuring details."]]),
    s("bone", "Bones", "Visualised bones are intact.", [["Abnormality", "[__] is seen in the visualised bones."]]),
  ] },
  { modality: "XRAY", name: "X-ray Lumbosacral Spine", sections: [
    s("align", "Alignment", "Lumbar lordosis is maintained. Vertebral alignment is normal. No spondylolisthesis.", [["Straightening", "Lumbar lordosis is straightened."], ["Listhesis", "Grade [__] spondylolisthesis is seen at [__] level."]]),
    s("vert", "Vertebral bodies", "Vertebral bodies are normal in height and density. Pedicles are intact.", [["Osteophyte", "Marginal osteophytes are seen at [__] level(s)."]]),
    s("disc", "Disc spaces", "Intervertebral disc spaces are maintained.", [["Narrowing", "Disc space is narrowed at [__] level."]]),
    s("si", "SI joints", "Both sacroiliac joints are normal.", [["Abnormality", "[__] sacroiliac joint shows [__]."]]),
  ] },
  { modality: "MAMMO", name: "Mammography (Bilateral)", sections: [
    s("rb", "Right breast", "Right breast shows normal fibroglandular tissue. No mass, architectural distortion or suspicious microcalcification is seen.", [
      ["Mass", "A [__] mass measuring [__] x [__] mm is seen in the [__] quadrant of the right breast."],
      ["Calcification", "Microcalcifications are seen in the right breast at [__]."]], "F"),
    s("lb", "Left breast", "Left breast shows normal fibroglandular tissue. No mass, architectural distortion or suspicious microcalcification is seen.", [
      ["Mass", "A [__] mass measuring [__] x [__] mm is seen in the [__] quadrant of the left breast."],
      ["Calcification", "Microcalcifications are seen in the left breast at [__]."]], "F"),
    s("ax", "Axilla", "No enlarged axillary lymph node is seen on either side.", [["Nodes", "Enlarged lymph node(s) is/are seen in the [__] axilla."]]),
    s("birads", "BI-RADS", "BI-RADS category: [__].", []),
  ] },
];
