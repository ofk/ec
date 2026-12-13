import {
  existsSync,
  readFileSync,
  readdirSync,
  mkdirSync,
  writeFileSync,
  lstatSync,
} from "node:fs";
import { workshop, workshopReview } from "../schemas/workshop.ts";
import { checkWorkshops, groupOf, workshopTexts, lengths, workshopHash } from "./workshops.ts";
import { buildSettings } from "./build-settings.ts";
import { citationOf } from "./site.ts";
import { checkOverlap } from "./exam-overlap.ts";
import { auditList, outputAudit } from "./audit.ts";
import { finalExam, finalReview } from "../schemas/final.ts";
import { checkFinals, outputFinals, reviewFinals, identity } from "./finals.ts";
import {
  outline,
  lexicon,
  school,
  sequence,
  schoolVocabulary,
  upperVocabulary,
  essentialVocabulary,
} from "../schemas/catalog.ts";
import { checkContexts, checkEssentials, checkUpper } from "./contexts.ts";
import { inputProfile } from "./vocabulary-planning.ts";
import { coverage, checkOutline, vocabulary, checkSequence } from "./coverage.ts";
import { spiral, spiralReview } from "../schemas/spiral.ts";
import { checkSpiral } from "./spiral.ts";
import { checkSchoolReviews } from "./school-reviews.ts";
import { schoolReview, reviewRecord } from "../schemas/review.ts";
import { reviewTargets, accepted } from "./reviews.ts";
import { permitted } from "./validate.ts";
import { z } from "zod";
import { lesson, plan, rights, source } from "../schemas/model.ts";
import { readJson } from "./json.ts";
import { expectedUnits, requiredUnits, validate, issue, sha, type Issue } from "./validate.ts";
const [action = "validate", requestedProfile, requestedEdition] = process.argv.slice(2);
const build = buildSettings(requestedProfile, requestedEdition);
const { profile, edition, scope, preview, outputKey } = build;
const partial = scope !== "course";
const required = requiredUnits(scope);
const reportDir = outputKey === "personal" ? "reports/" : "reports/" + outputKey + "/";
const issues: Issue[] = [];
const inputs: Record<string, string> = {};
function load<T extends z.ZodType>(path: string, schema: T): z.output<T>[] {
  try {
    if (!lstatSync(path).isFile()) throw Error("通常ファイルが必要");
    const bytes = readFileSync(path);
    inputs[path] = sha(bytes);
    const parsed = schema.safeParse(
      readJson(new TextDecoder("utf8", { fatal: true }).decode(bytes)),
    );
    if (parsed.success) return [parsed.data];
    for (const i of parsed.error.issues)
      issues.push(issue("SCH-01", path, i.path.join("."), i.message, path));
  } catch (e) {
    issues.push(issue("SCH-01", path, "file", String(e), path));
  }
  return [];
}
function files<T extends z.ZodType>(dir: string, schema: T) {
  if (!existsSync(dir)) return [];
  if (!lstatSync(dir).isDirectory()) throw Error(dir);
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = dir + "/" + name;
      if (!name.endsWith(".json")) {
        issues.push(issue("SCH-01", path, "file", "JSON のみ", path));
        return [];
      }
      const rows = load(path, schema);
      if (rows.some((row) => (row as { id: string }).id + ".json" !== name))
        issues.push(issue("REF-01", path, "id", "ID とファイル名が不一致", path));
      return rows;
    });
}
const recognized = new Set([
  "data/curriculum/outline.json",
  "reference-data/lexicon.json",
  "reference-data/school.json",
  "reference-data/sequence.json",
  "reference-data/school-vocabulary.json",
  "reference-data/upper-vocabulary.json",
  "reference-data/essential-vocabulary.json",
  "reference-data/raw/NGSL_1.2_stats.csv",
]);
for (const dir of ["data", "reference-data", "assets"]) {
  if (!existsSync(dir)) continue;
  for (const entry of readdirSync(dir, {
    recursive: true,
    withFileTypes: true,
    encoding: "utf8",
  })) {
    const path = entry.parentPath + "/" + entry.name;
    if (entry.isDirectory()) continue;
    if (entry.isSymbolicLink()) throw Error("入力リンク禁止 " + path);
    if (
      !recognized.has(path) &&
      !/^data\/(curriculum\/(?:units|finals)|rights|lessons|workshops|workshop-reviews|spiral|spiral-reviews|school-reviews|reviews|final-reviews|sources)\/[A-Za-z][A-Za-z0-9._-]*\.json$/.test(
        path,
      ) &&
      !/^assets\/[A-Za-z][A-Za-z0-9._-]*\.wav$/.test(path)
    )
      issues.push(issue("SCH-01", path, "file", "未定義の正本形式", path));
  }
}
const plans = files("data/curriculum/units", plan).filter((p) => required.includes(p.id));
const material = files("data/lessons", lesson);
const lessons = material.filter((l) => required.includes(l.id));
const later = material.filter((l) => !required.includes(l.id));
const outsideIds = new Set(later.flatMap((l) => [l.id, ...l.columns.map((c) => c.id)]));
const outsideAudio = new Set(
  later.flatMap((l) => [...l.words, ...l.sentences].map((w) => w.audio.id + ".wav")),
);
const licenses = files("data/rights", rights);
const sources = files("data/sources", source);
const allFinals = files("data/curriculum/finals", finalExam);
const finals = allFinals.filter((f) => required.includes(f.levelRef + "-U12"));
const excludedFinals = allFinals.filter((f) => !finals.includes(f));
for (const f of excludedFinals) outsideAudio.add(f.listening.audio.id + ".wav");
const examReviews = files("data/final-reviews", finalReview).filter(
  (r) => !excludedFinals.some((f) => f.id === r.id),
);
issues.push(...reviewFinals(finals, examReviews, !preview));
const reviews = files("data/reviews", reviewRecord).filter((r) => !outsideIds.has(r.entityId));
const asset = (id: string) => {
  const path = "assets/" + id + ".wav";
  if (!existsSync(path) || !lstatSync(path).isFile()) return undefined;
  const audio = readFileSync(path);
  inputs[path] = sha(audio);
  return audio;
};
issues.push(
  ...validate(plans, lessons, licenses, sources, profile, !preview, asset, reviews, scope),
);
const [course] = load("data/curriculum/outline.json", outline);
const finalIssues = course
  ? checkFinals(finals, course, plans, lessons, licenses, profile, asset)
  : [];
const allRecaps = files("data/spiral", spiral);
const recaps = allRecaps.filter((r) => required.includes(r.id));
const excludedRecaps = allRecaps.filter((r) => !required.includes(r.id));
for (const r of excludedRecaps)
  for (const entry of r.entries) outsideAudio.add(entry.audio.id + ".wav");
const recapReviews = files("data/spiral-reviews", spiralReview).filter(
  (r) => !excludedRecaps.some((b) => b.id === r.id),
);
const recap = checkSpiral(
  recaps,
  recapReviews,
  plans,
  lessons,
  finals,
  licenses,
  profile,
  asset,
  !preview,
  scope,
);
issues.push(...recap.issues);
const allWorkshops = files("data/workshops", workshop);
const workshops = allWorkshops.filter((w) => required.includes(groupOf(w.id).last));
const excludedWorkshops = allWorkshops.filter((w) => !workshops.includes(w));
for (const w of excludedWorkshops) for (const c of w.cases) outsideAudio.add(c.audio.id + ".wav");
const workshopReviews = files("data/workshop-reviews", workshopReview).filter((r) =>
  required.includes(groupOf(r.id).last),
);
issues.push(
  ...checkWorkshops(
    workshops,
    workshopReviews,
    lessons,
    plans,
    required,
    licenses,
    profile,
    asset,
    !preview,
  ),
);
for (const file of existsSync("assets") ? readdirSync("assets") : []) {
  if (!inputs["assets/" + file] && !outsideAudio.has(file))
    issues.push(issue("RGT-01", file, "audio", "参照・権利記録がない音声"));
}
const [baseline] = load("reference-data/school.json", school);
const [ngsl] = load("reference-data/lexicon.json", lexicon);
const [matrix] = load("reference-data/sequence.json", sequence);
const [scenePlan] = load("reference-data/school-vocabulary.json", schoolVocabulary);
const [upperPlan] = load("reference-data/upper-vocabulary.json", upperVocabulary);
finalIssues.push(
  ...checkOverlap(finals, plans, lessons, recaps, [
    ...(upperPlan?.units.map((u) => u.listeningSample) ?? []),
    ...workshops.flatMap(workshopTexts),
  ]),
);
issues.push(...finalIssues);
const upper =
  upperPlan && checkUpper(upperPlan.units, plans, lessons, !preview, required.slice(60));
if (upper) issues.push(...upper.issues);
const [basicPlan] = load("reference-data/essential-vocabulary.json", essentialVocabulary);
const essentials = basicPlan && checkEssentials(basicPlan.units, plans, lessons, !preview);
if (essentials) issues.push(...essentials.issues);
const contexts = scenePlan && checkContexts(scenePlan.units, plans, lessons, !preview);
if (contexts) issues.push(...contexts.issues);
if (matrix) issues.push(...checkSequence(matrix, plans, lessons, sources));
const pins = {
  "reference-data/upper-vocabulary.json":
    "d755f33c9bdf836823933a16871d7a06cba479beb27c1b50028bf7eda44f20ac",
  "data/sources/footChildren.json":
    "3191e686f6ddaeb576c1114969db61dd6a4b43b91d96e5d1518e4159ffc71290",
  "data/sources/footCognate.json":
    "b7ea16d5d031a2e5cbf5483700ee828517f7bf94580527411847e6832edb2dc3",
  "data/sources/footForms.json": "5812424bb29a712cb8360433e655a1ba123818b2bc8096520c61e4defef98ca8",
  "data/sources/footOrder.json": "23a84641df78e52a9d6672c878c3f385915d694ecadb9d9b955a4ba8e94939e8",
  "data/sources/footPersistence.json":
    "a913c6a8901f27ab0e995cf7c32d0c7e93ada64ecb4a9381a3e1897a195a9fdf",
  "data/sources/footVowel.json": "806a18fda28c916ddd24f9bbbbef57abebb933a9c521ba28ea7443e9fb926819",
  "data/sources/lexicalProductivity.json":
    "9449c4a7cbfcb0d9be6b07ba0d591a346562ee837f289c6208e6532f1c8941a1",
  "data/sources/meBooks.json": "8a7636d45bf7d7d6cae3bc63a721a1a8a2f3b0a69894337b0d8fdc446c5a8c65",
  "data/sources/meNasal.json": "ee523f8a4e0238c06d7cdf0ef9f63a96c4ae98ff11208fc8d16dea8eeafd57d7",
  "data/sources/meNorse.json": "89a4911b02041948376e48608ed3840eeab827877fcb9b4c43f676c4d04ec68b",
  "data/sources/mePlural.json": "44ca99c0734c1a77ea709f55fb17a29fe8bae100eda4331124cb1faf28caacb3",
  "data/sources/oeMasculine.json":
    "4440cb96df47d7cd3ac420e84dea0c55823b9a156b08c41793eaaa03e36cb705",
  "data/sources/oeNeuter.json": "d4a79d6480f518cd12202525ba7a97cd8c4bafe5e11e380b25b1e1b487478398",
  "data/sources/oeNorthern.json":
    "caaf0a11a6a268543914ce05dbd38b63af05a0ee582912b2098b5697223dfc35",
  "data/sources/oeSchwa.json": "de48dede53a74143120f4994857cca44f49f61de62f6d8a1b377ecb00ae4f4e3",
  "data/sources/pluralGuide.json":
    "3ebcc2e69929cfe41117bef45fd6929bfafbcc2a394201cd137b21a64eda7d96",
  "data/sources/connectedSpeech.json":
    "b65d41315c9d6fa270abd6e346271ec3503f30a07f632f06e23415566f274b42",
  "data/sources/getEntry.json": "a980a4ebf9378d6d017bf66a268629682613dfb76af682082205e23d72aa3a01",
  "data/sources/linguistics2.json":
    "ff830ddb9d8e0667dcc7264436f7a61fdebcff7118399b4159b44c50d8b91014",
  "data/sources/pinTrajectory.json":
    "85476fe5ad6803f5b62d7b97ac754ba89d5bdf88c36c503163d5f00a640b0ae9",
  "data/sources/sendEntry.json": "f219a60714eb8aaf35e63c4e50f484d85ecb27b15b43c4928d34254c8695904a",
  "data/sources/wordClass.json": "d79ea9caa95d708605701cbf3d58707f698575e7f28aee9a2be864fae5f4e0e6",
  "data/sources/dailyChoice.json":
    "8b84e7d16be9c5d2d8695b484e918ff14c21619aab435930d41ed231e26f58d9",
  "data/sources/dailyCount.json":
    "99e2bb8fd219316472f654323bd8d3bf4a1c715d28871c7cbb12bfd83565dc14",
  "data/sources/dailyCulture.json":
    "85ec3ba4cc1b111f9821bd55dc838c1549a8227e77200f4b9fcb018fd5ccba38",
  "data/sources/dailyFuture.json":
    "145e545521c64c983ef7e85ba547b9a43458116d142043a64a581c40dce08b29",
  "data/sources/dailyLink.json": "5f26e6e26e1e8f8ea9d4b681d6b6f4a52be7bcbbf8ee7b8a0eebdbbb382d8dda",
  "data/sources/dailyModal.json":
    "209656898946d7c83a2380e9febb318492172858702263e09f57775764714ae1",
  "data/sources/dailyPast.json": "f608ea1f1de6b3c46947327a1fdf06e1e7a5f8caf9d24b5fa1c26faf8464f4dc",
  "data/sources/dailyPossess.json":
    "77acbc0809309e56e4ebc873fc252c1ef2d45f96d399e08247a6d303c5bb7532",
  "data/sources/dailyRequest.json":
    "6193f14c39283c1fe9ea81f2ac29a6d3416b89025156087757384201d90cbed2",
  "data/sources/dailyState.json":
    "2e9fde6881eaaadb017a83f4916aa9b12752315c92beb805218d8b7377860d80",
  "data/sources/dailyAdverb.json":
    "bbce27adb2223dd0e363e9852c6914b645a972a7a16383779f3c2f37ef6bbbd3",
  "data/sources/dailyCompare.json":
    "2321caa0160c90382e82b81fe15f59c090744381c0bfcee85110a06c5fc5a8c3",
  "data/sources/basicTime.json": "0fd0f0c34a8df8339408a67c84a42d3a1254abd09215d8725854d6a3592090de",
  "data/sources/basicVerb.json": "336c1e9fe931874b6ec277858f17bb965b0e84516bac97d58c1e5a5dfaca739b",
  "data/sources/basicWish.json": "bee5dbd06f00f6b8a66f4e232da099200cb2d0a8646c91ff8c65c640be52cabc",
  "data/sources/finaleClause.json":
    "aa1d7076403625b2e192b66077a0b13aa15904c956bba4e9f84984d1dca2c4a9",
  "data/sources/finaleGerund.json":
    "ef381a1ba54c01c77f7e79dbf2ba5e0bb79618ad50f4d0ea09b75f7eb0f8dd4e",
  "data/sources/finalePassive.json":
    "b58525acc9473df36d2b6e0198e21ba8e69482221a81080d1cff85a4e52533d2",
  "data/sources/finalePurpose.json":
    "dc6c0ab33b4bf68b4a7145ec2ed96f1fa5a44273caf6c05aca0d82dce1e8b565",
  "data/sources/finaleRelative.json":
    "5c7fa9e202708fc6fcb73ace56f361a17eae53e56e6aaf5561de2e354eed45dc",
  "data/sources/finaleReport.json":
    "b7eea209622ea8b4eb0729af41e9c222bf6049a3888855bd132330d11599db9e",
  "data/sources/basicArg.json": "bfd3cd7b2dda2cd278d972f60dbe32276601fbef91dcb56c254e98b53f696cf1",
  "data/sources/basicOne.json": "73eeeec464189a325f614ffadc2c3768cd97ff3a572ce3780c0830c6fafd1114",
  "data/sources/basicPerf.json": "4afee3e6e4235845dbd4b4c3a2c5e4b7ffc374bad59a6c8eda2c8895829b0bf3",
  "data/sources/basicQuote.json":
    "e6c9bab2c25b957424832f139f897c48d6228c9728cc8b405f5e7513fec53e95",
  "data/sources/basicSay.json": "7cfc55bd728b8d10b9007e80ee29c9567b01691cc14098ab4474c24128b513d9",
  "data/sources/basicSteps.json":
    "0a8ea343288bf82e60c148ae812de38e767bae08231d5d13b6539099ecbe5949",
  "data/sources/basicClause.json":
    "c664098b599e8524e6bd87eb6db9ca82fc941d2e467724dc2ea0bc85e08c168e",
  "data/sources/basicDef.json": "45694b1ebbd554809d3b56e4ea0bb07536bc1948555f583a6104ccd4eb16b0bf",
  "data/sources/basicDouble.json":
    "fc42e24c51263c59bc8243e0d70c33299bbee8690a8e405659a60ec14cd0bd51",
  "data/sources/basicErg.json": "4cb9e6094fa3c9674adc8ac2ce9bbab0df37e3c134bd697433f8a90cbc9185d6",
  "data/sources/basicLink.json": "7fbfb64fa5d0c873b51177d778c2cf7d5636902f2d038b1eb842fc3a9ce571b8",
  "data/sources/basicNeg.json": "3587ba73a002d9d424f9d5ff7d28c5efaf194c8a652323cae5842e1b6ffe25f4",
  "data/sources/basicPlace.json":
    "ecc74c68de0fd8033683181bd121e1d5d1135daa06dfa6b0ee853d04a0137fb9",
  "data/sources/basicPresent.json":
    "b9b9a30f8b1f5a419c6a5dd145efa2c905b96ef38846ee849bbc9e92c0f9e509",
  "data/sources/basicPron.json": "256c782c1bc73ef4c822fe19eab70d6f55b372c1f2459c326fc8748fef0859b9",
  "data/sources/basicThere.json":
    "b27f6e757b0c3f69f8a430df7df3d86a53a82ab6129a42d551955953c2fbffc3",
  "data/sources/basicThis.json": "3630ab64795830d7343b40e813283bc10f6e66ac95ea4dd40525af983ed65af1",
  "data/sources/cgAdv1.json": "38297741556fab2e49bf27bc4ef89bd87142f1c479f79a6e91c458fb2d5bae3d",
  "data/sources/cgAdv2.json": "3728011f7a3b2b419e8165faca73c792effa8065c70de9928c5127c20afafd1f",
  "data/sources/cgAdv3.json": "a783a21ae6d5ba327fd070fe3d70657b6e8d7d3a21697cf3de1a86743836ea4a",
  "data/sources/cgAdv4.json": "e22ab7a0c9f08543e42624ff3f973d3902d73f74c69c4697ae9b2cfbaabeabee",
  "data/sources/cgAdv5.json": "623a171ee8e46eace5aec623c5abdd394297714be41f68706e037ff7c9fd90c9",
  "data/sources/cgAdv6.json": "85f0d38782dec77bf49f1c56642ac870673c707228491fe20e669497d81d64d5",
  "data/sources/cgAdv7.json": "3b71933b50f8b68b419d25f04d1b97085d583dc30cfd5941a9ca479558e02d30",
  "data/sources/cgAdv8.json": "f651548ec6a20dcedc2ec7081fd1bc9ea7ff666024963e2894914824d63fad4b",
  "data/sources/cgAdv10.json": "54f727a51ccd19c2e5d1ba5e9bd5facaf633f011bf7a8d0534aef066eb04d27a",
  "data/sources/cgAdv11.json": "098b8ae4c04fc18c349360e114e78360fab6b24cfde2bf771fbbd20119fc4b89",
  "data/sources/cgAdv12.json": "7614c4fb3e7859a63dbfe8f88e82dcb4d75f893c810e2dc982d4f5582141fb0c",
  "data/sources/cgAdv9.json": "4b9c4c810b92296daa795a07baff3b5d25c34890f2784a33c8c3b18bd1a4c47a",
  "data/sources/cefr.json": "611037886c27212debedd7cbb9cbba44144c8a8a1e06114d8bc419541051c08e",
  "data/sources/helloRef.json": "dce6366af6c8d66ec0a3f481b319e4931e4636af982f15164b2ede5619e9213e",
  "data/sources/hiRef.json": "c8434baa48582a98152a84c62b3d7677e572916fca30be9edd447db5c61f3cf4",
  "data/sources/retrieval.json": "1e96f3beb61c40aefb4583781fec284ed50308da908adbc56694acb9b5c756b1",
  "data/sources/vocatives.json": "038b2420d55394f5cae249d83a459594d9ddfbb20ebda1312d3939fe475bcf0b",
  "data/sources/primary.json": "33f12c8068b83213ea67e510b7a04908075faa70e4c8466514dc4d2f297cac35",
  "data/sources/primaryGuide.json":
    "06a1f03b95c0d52e7b4b64ac7862f670ec65d9faeb3f9be405f829a52a568a93",
  "data/sources/junior.json": "038bbe27f15db039370232389f9a141bcb2c8c7af5e4b6e2569b6197ecb1bead",
  "data/sources/juniorGuide.json":
    "56b2a29bd872e750b37821884ea37215a75270873dbec41422dfd965ca831055",
  "data/sources/ngsl.json": "85d9dbb61024c651a6c4086c72515aac19d6095de5da8a128949714045da3eea",
  "reference-data/essential-vocabulary.json":
    "435e25613a040334d09002f02d352df85718b9c95148ccd7c65bb4485e23de46",
  "data/sources/grades.json": "0b82803e3a852ad36df6f4f32c25101a1cbc70c951f472cf51142b824aa02cf9",
  "data/sources/criteria.json": "5aaef1f33c72f3dbece5930714d9a0000329fc88e07e6847f1d8daad2ffcc6ae",
  "data/sources/eiken.json": "66f6679cc9d7a2d5b30471f75685798ed13ed5c755d8a39662ae242a79517395",
  "data/sources/policy.json": "431011e7e56a7266ea46058e07e534f2b9cb6db89ca327c198d3d90009544b10",
  "reference-data/school-vocabulary.json":
    "5d5f269e907cc03aeb86b11fd7971e7bb5ccba685f7ab2e8f7ff75337d109b1f",
  "reference-data/sequence.json":
    "34dcac5a5ef3bdb1f418713577636abf13c8ff41115af38495ce24df665f469e",
  "data/curriculum/outline.json":
    "92ddf74e64919d79d85a659dd01be1b56417674c8accccb63b521204ae208fec",
  "data/curriculum/units/L00-U01.json":
    "6a97a23b6fd825c3b0624f936e091dca43d0b02def08dd8f0863939a3ec458f3",
  "reference-data/lexicon.json": "44d8c094bf5f1b1ab9773733a241d9d646dba1336df8abaa2f791831260b71ff",
};
for (const [path, hash] of Object.entries(pins))
  if (inputs[path] !== hash)
    issues.push(issue("CUR-02", path, "hash", "凍結した基準・章仕様に差分", path));
// The digest covers the ordered unit ID and the SHA-256 of the exact plan file.
for (const [start, end, hash] of [
  [0, 36, "eac2eac2356c0f1108b66360d8b61bb952a20f45142ec564f9094237162e6181"],
  [60, 84, "ec19e96a67a1beab7e69c2c12fdc8f1fbbfebd42ffd5450612dfa0a573a9562f"],
  [84, 108, "cb54e6e2c76b17fd5d826736cb68b3254a0cc8b6cd60b98c9b70ca2ec0301dfb"],
  [108, 120, "8c1ef258ae0a0e2939022ce0c10330f7eac4bcf3ea8399d704b9e8780fe1398c"],
  [36, 60, "e4375a5e687ea8f17579e1ca895335aed34125aa660e7eb54af22373913d51e4"],
] as const) {
  const ids = expectedUnits.slice(start, end);
  const rows = ids.map((id) => id + " " + inputs["data/curriculum/units/" + id + ".json"]);
  if (sha(rows.join("\n")) !== hash)
    issues.push(
      issue("CUR-02", ids[0], "batch", "章仕様・目標・評価の固定範囲に変更 " + ids.at(-1)),
    );
}
for (const row of [course, baseline, ngsl, matrix, scenePlan, upperPlan, basicPlan])
  if (row && !permitted(licenses, profile, row.rightsRef))
    issues.push(issue("RGT-01", row.id, "rightsRef", "基準の権利を確認"));
if (course) issues.push(...checkOutline(course, sources, plans));
let lexemes;
if (ngsl)
  try {
    const path = "reference-data/raw/NGSL_1.2_stats.csv";
    const raw = readFileSync(path);
    inputs[path] = sha(raw);
    if (
      !sources.some(
        (s) => s.id === ngsl.sourceRef && s.hash === ngsl.sha256 && s.license === "CC-BY-SA-4.0",
      )
    )
      throw Error("NGSL 出典");
    lexemes = vocabulary(raw, ngsl, lessons);
    const { assignments } = lexemes;
    if (
      upperPlan &&
      (upperPlan.sourceRef !== ngsl.sourceRef ||
        upperPlan.attribution !== lexemes.attribution ||
        upperPlan.units
          .slice(0, 48)
          .some((row) =>
            row.frames
              .flat()
              .some((w) => !assignments.some((a) => a.lemma === w && a.unitRef === row.unitRef)),
          ))
    )
      issues.push(issue("CUR-02", upperPlan.id, "units", "上位の語彙とNGSL期限が不一致"));
    if (
      basicPlan?.units.some((row) =>
        row.lemmas.some((w) => assignments.some((a) => a.lemma.toLowerCase() === w.toLowerCase())),
      )
    )
      issues.push(issue("CUR-02", basicPlan.id, "units", "独自の補充語と頻度表が重複"));
    if (
      scenePlan &&
      (scenePlan.sourceRef !== ngsl.sourceRef ||
        scenePlan.attribution !== lexemes.attribution ||
        scenePlan.units.some((row) =>
          row.lemmas.some(
            (lemma) => !assignments.some((a) => a.lemma === lemma && a.unitRef >= row.unitRef),
          ),
        ))
    )
      issues.push(issue("CUR-02", scenePlan.id, "units", "出典、頻度表と章別期限を確認"));
    if (
      !preview &&
      lexemes.byUnit.some(
        (u) => required.includes(u.unitRef) && (u.missing.length || u.late.length),
      )
    )
      issues.push(issue("VOC-01", ngsl.id, "missing", "未指導または導入遅延"));
  } catch (e) {
    issues.push(issue("CUR-02", "ngsl", "manifest", String(e)));
  }
if (
  baseline &&
  (inputs["reference-data/school.json"] !==
    "e1f520cbb3a1f7de69065d0ee68e6e260f65201eb9b88548c033d49194cc3ae4" ||
    baseline.items.some((i) => i.unitRef > "L04-U12") ||
    baseline.sourceRefs.some((s) => !sources.some((r) => r.id === s)))
)
  issues.push(issue("CUR-03", "school", "manifest", "学校基準の変更・不足"));
const reviewIndex = lessons.flatMap((l) => {
  const p = plans.find((plan) => plan.id === l.id);
  return p
    ? reviewTargets(l, p, sources).map((t) => ({ ...t, accepted: accepted(reviews, t) }))
    : [];
});
const mappingReviews = files("data/school-reviews", schoolReview);
const detail = baseline
  ? coverage(
      plans,
      lessons,
      baseline,
      finals
        .filter((f) => course && !finalIssues.some((i) => i.entityId === f.id))
        .map((f) => f.id),
      scope,
    )
  : undefined;
if (detail) {
  const checked = checkSchoolReviews(
    detail.school,
    inputs["reference-data/school.json"],
    mappingReviews,
    reviewIndex,
    reviews,
    !preview,
  );
  issues.push(...checked.issues);
  detail.school = checked.school;
  for (const p of plans)
    for (const m of p.schoolMappings) {
      const row = [...detail.school.primary, ...detail.school.junior].find(
        (i) => i.id === m.itemRef && i.unitRef === p.id,
      );
      if (
        !row?.assessed ||
        p.schoolMappings.filter((a) => a.itemRef === m.itemRef).length !== 1 ||
        (lessons.some((l) => l.id === p.id) && (!row.taught || !row.practiced))
      )
        issues.push(issue("CUR-03", p.id, m.itemRef, "対応先・根拠が不正"));
    }
}
if (!preview && detail) {
  for (const item of [...detail.school.primary, ...detail.school.junior])
    if (!item.assessed || !item.taught || !item.practiced)
      issues.push(issue("CUR-03", item.id, "mapping", "指導・練習・評価の根拠不足"));
  for (const ref of detail.missingFinals) {
    const cause = finalIssues.find((i) => i.entityId === ref);
    const reason = cause
      ? "段階試験を収録できません（" + cause.code + " " + cause.message + "）"
      : finals.some((f) => f.id === ref)
        ? "課程の定義を確認できず段階試験を検証できません"
        : "段階試験が未定義です";
    issues.push(issue("ASM-01", ref, "assessment", reason));
  }
}
if (action === "compile" && !lessons.length)
  issues.push(issue("CUR-01", "curriculum", "lesson", "教材なし"));
const counts = {
  plans: plans.length,
  lessons: lessons.length,
  senses: lessons.flatMap((l) => l.words).length,
  constructions: lessons.flatMap((l) => l.constructions).length,
  lexicalFrames: lessons.flatMap((l) => l.constructions.filter((g) => g.lexicalRefs)).length,
  columns: lessons.flatMap((l) => l.columns).length,
  audio: lessons.flatMap((l) => [...l.words, ...l.sentences]).length,
  exams: plans.length,
  levelExams: finals.length,
  levelExamReviews: examReviews.length,
  levelAudio: finals.length,
  recapAudio: recaps.flatMap((b) => b.entries).length,
  recapReviews: recapReviews.length,
  workshops: workshops.length,
  workshopReviews: workshopReviews.length,
  workshopAudio: workshops.flatMap((w) => w.cases).length,
  workshopRetries: workshops.flatMap((w) => w.retries).length,
  workshopRepairs: workshops.flatMap((w) => w.repairs).length,
  workshopVocabulary: workshops.flatMap((w) => w.vocabulary).length,
  sentences: lessons.flatMap((l) => l.sentences).length,
  activities: lessons.flatMap((l) => l.activities).length,
  phonology: lessons.flatMap((l) => l.phonology).length,
  sources: sources.length,
  reviewRecords: reviews.length,
};
const missing = required.filter((id) => !lessons.some((l) => l.id === id));
issues.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b), "en"));
const errors = issues.filter((i) => i.severity === "error");
const manifest = {
  schemaVersion: 1,
  profile,
  edition,
  inputs,
  counts,
  errors: errors.length,
  rights: licenses.map((r) => ({
    id: r.id,
    license: r.license,
    allowed: permitted(licenses, profile, r.id),
    dependencies: r.dependencies,
  })),
  excluded: [...later, ...excludedFinals, ...excludedWorkshops].map((r) => r.id),
  substitutions: [],
};
function output(path: string, value: unknown) {
  mkdirSync(path.slice(0, path.lastIndexOf("/")), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
}
output(reportDir + "reviews/index.json", reviewIndex);
output(
  reportDir + "reviews/history.json",
  reviews.map((r) => ({
    id: r.id,
    entityId: r.entityId,
    method: r.method,
    reviewedAt: r.reviewedAt,
    current: reviewIndex.some((t) => t.entityId === r.entityId && t.contentHash === r.contentHash),
    status: r.status,
  })),
);
output(reportDir + "validation.json", { ...manifest, issues });
output(reportDir + "coverage.json", {
  profile,
  edition,
  counts,
  expectedUnits: required,
  missing,
  recap: recap.coverage,
  workshops: workshops.map((w) => ({
    id: w.id,
    levels: groupOf(w.id).levels,
    retries: w.retries.map((r) => r.unit),
    skills: w.repairs.map((r) => r.skill),
    cases: w.cases.map((c) => {
      const [reading, listening, writing, speaking] = lengths(c);
      return { title: c.title, reading, listening, writing, speaking, notes: c.notes.length };
    }),
    fingerprint: workshopHash(w, lessons, plans),
    review: workshopReviews.find((r) => r.id === w.id)?.status,
  })),
  lexemes,
  deadlines: lexemes?.byUnit.filter((row) => required.includes(row.unitRef)),
  inputProfile: inputProfile(lessons, finals),
  contexts: contexts?.progress,
  upper: upper?.progress,
  essentials: essentials?.progress,
  ...detail,
});
console.log(
  profile,
  edition,
  counts,
  "missing units",
  missing.length,
  "errors",
  errors.length,
  "reviews",
  issues.filter((i) => i.severity === "review").length,
);
for (const e of errors.slice(0, 8)) console.error(e.code, e.entityId, e.field, e.message);
if (errors.length) {
  console.error("検証結果", reportDir + "validation.json");
  process.exitCode = 1;
} else if (action === "compile") {
  const used = plans.filter((p) => lessons.some((l) => l.id === p.id));
  output("generated/course.json", {
    outline: partial ? { ...course, levels: course.levels.slice(0, required.length / 12) } : course,
    school: {
      primary: detail!.school.primary.length,
      junior: detail!.school.junior.length,
      assessed: [...detail!.school.primary, ...detail!.school.junior].filter(
        (r) => r.taught && r.practiced && r.assessed,
      ).length,
    },
    finals: finals
      .filter(
        (f) =>
          !reviewFinals(
            [f],
            examReviews.filter((r) => r.id === f.id),
            true,
          ).length,
      )
      .map(identity),
    mapped: [...detail!.school.primary, ...detail!.school.junior]
      .filter((row) => row.assessed && row.taught && row.practiced)
      .map((row) => ({ id: row.id, unit: row.unitRef, objective: row.mapping!.objectiveRef })),
    plans: used,
    workshops,
    lessons,
    recaps,
    readingLengths: Object.fromEntries(
      finals.map((f) => [f.id, f.reading.passage.trim().split(/\s+/u).length]),
    ),
    sources: sources
      .filter(
        (s) =>
          lessons.some((l) => l.sourceRefs.includes(s.id)) ||
          course.levels.some((level) => level.milestones.some((m) => m.sourceRefs.includes(s.id))),
      )
      .map(citationOf),
    profile,
    edition,
  });
  outputFinals(finals, build, asset);
  if (!preview) outputAudit(auditList(lessons, recaps, finals, reviewIndex, workshops), build);
  output("generated/manifest.json", manifest);
}
