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
];
