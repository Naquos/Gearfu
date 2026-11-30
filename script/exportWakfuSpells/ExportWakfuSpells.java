import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.io.BufferedWriter;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.lang.reflect.Proxy;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Properties;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.GZIPInputStream;
import java.util.zip.GZIPOutputStream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

public final class ExportWakfuSpells {
    private static final String[] LANGUAGES = {"fr", "en", "es", "pt"};
    private static final String[] ELEMENT_NAMES = {"feu", "eau", "terre", "air"};
    private static final int[] PLAYABLE_CLASS_IDS = {
            1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20
    };
    private static final int MAX_LEVEL = 245;
    private static final int EXPECTED_CLASS_COUNT = PLAYABLE_CLASS_IDS.length;
    private static final int EXPECTED_SPELL_COUNT = 758;
    private static final Pattern NUMBER = Pattern.compile(
            "(?<![\\p{L}\\p{N}])[-+]?\\d+(?:[.,]\\d+)?(?![\\p{L}\\p{N}])");
    private static final Pattern AREA_TOKEN = Pattern.compile("\\[ar(\\d+)]");
    private static final Gson GSON = new GsonBuilder()
            .disableHtmlEscaping()
            .setPrettyPrinting()
            .create();

    private static final Map<Integer, eZC> EFFECT_CACHE = new HashMap<>();
    private static final Map<String, MU> TRANSLATORS = new HashMap<>();
    private static final Set<String> RENDER_WARNINGS = new HashSet<>();
    private static final eYD GROUP_RENDERER = new eYD();
    private static final eYA ACTION_RENDERER = new eYA();

    private ExportWakfuSpells() {
    }

    public static void main(String[] args) throws Exception {
        if (args.length < 2 || args.length > 3) {
            throw new IllegalArgumentException(
                    "Usage: ExportWakfuSpells <Wakfu-root> <Gearfu-resources-root> [candidate-output-directory]");
        }

        Path wakfuRoot = Path.of(args[0]).toAbsolutePath().normalize();
        Path resourcesRoot = Path.of(args[1]).toAbsolutePath().normalize();
        Path outputRoot = args.length == 3
                ? Path.of(args[2]).toAbsolutePath().normalize()
                : resourcesRoot;
        Files.createDirectories(outputRoot);

        Path existingSpellsPath = resourcesRoot.resolve("sorts_1.91.json.gz");
        JsonObject existing = readGzipJson(existingSpellsPath);
        Map<Integer, JsonObject> existingSpellById = indexExistingSpells(existing);
        Map<String, Properties> translations = loadTranslations(wakfuRoot);
        Path temporaryDirectory = Files.createTempDirectory("wakfu-spell-export-");
        Path spellData = null;
        Path groupData = null;
        Path effectData = null;

        try {
            spellData = extractBdata(wakfuRoot, "66", temporaryDirectory);
            groupData = extractBdata(wakfuRoot, "29", temporaryDirectory);
            effectData = extractBdata(wakfuRoot, "68", temporaryDirectory);

            apC spellTable = new apC(spellData.toString(), 66);
            apC groupTable = new apC(groupData.toString(), 29);
            apC effectTable = new apC(effectData.toString(), 68);
            installEffectSource(effectTable);
            installGroupTable(groupTable);
            installClientRenderer();

            ExportResult result = exportSpells(spellTable, existing, existingSpellById, translations);
            JsonObject root = new JsonObject();
            root.add("imageDict", existing.get("imageDict").deepCopy());
            root.add("classes", result.classes);

            JsonArray levelRoot = result.levelClasses;
            Path candidateSpells = outputRoot.resolve("sorts_1.91.candidate.json.gz");
            Path candidateLevels = outputRoot.resolve("sortsLevel.candidate.json.gz");
            writeGzipJson(candidateSpells, root);
            writeGzipJson(candidateLevels, levelRoot);

            JsonObject report = new JsonObject();
            report.addProperty("spellCount", result.spellCount);
            report.addProperty("classCount", result.classCount);
            report.addProperty("missingNameCount", result.missingNameCount);
            report.addProperty("missingDescriptionCount", result.missingDescriptionCount);
            report.addProperty("missingEffectBranchCount", result.missingEffectBranchCount);
            report.addProperty("missingEffectDataBranchCount", result.missingEffectDataBranchCount);
            report.addProperty("missingTextTemplateBranchCount", result.missingTextTemplateBranchCount);
            report.addProperty("emptyRenderedEffectBranchCount", result.emptyRenderedEffectBranchCount);
            report.addProperty("levelDependentTextBranchCount", result.levelDependentTextBranchCount);
            JsonArray warnings = new JsonArray();
            result.warnings.forEach(warnings::add);
            report.add("warnings", warnings);
            JsonObject ignoredClassCounts = new JsonObject();
            result.ignoredClassCounts.forEach(
                    (classId, count) -> ignoredClassCounts.addProperty(Integer.toString(classId), count));
            report.add("ignoredClassCounts", ignoredClassCounts);
            JsonObject spellCountsByClass = new JsonObject();
            result.spellCountsByClass.forEach(
                    (classId, count) -> spellCountsByClass.addProperty(Integer.toString(classId), count));
            report.add("spellCountsByClass", spellCountsByClass);
            JsonArray rendererWarnings = new JsonArray();
            RENDER_WARNINGS.stream().sorted().limit(100).forEach(rendererWarnings::add);
            report.add("rendererWarnings", rendererWarnings);
            Path reportPath = outputRoot.resolve("sorts-export-report.json");
            try (BufferedWriter writer = Files.newBufferedWriter(reportPath, StandardCharsets.UTF_8)) {
                GSON.toJson(report, writer);
            }

            System.out.println("Playable spells exported: " + result.spellCount);
            System.out.println("Classes: " + result.classCount);
            System.out.println("Missing names/descriptions: " + result.missingNameCount
                    + "/" + result.missingDescriptionCount);
            System.out.println("Missing effect branches: " + result.missingEffectBranchCount
                    + "; level-dependent text branches: " + result.levelDependentTextBranchCount);
            System.out.println("Warnings: " + result.warnings.size());
            System.out.println("Candidate files:");
            System.out.println("  " + candidateSpells);
            System.out.println("  " + candidateLevels);
            System.out.println("  " + reportPath);
        } finally {
            if (spellData != null) {
                Files.deleteIfExists(spellData);
            }
            if (groupData != null) {
                Files.deleteIfExists(groupData);
            }
            if (effectData != null) {
                Files.deleteIfExists(effectData);
            }
            Files.deleteIfExists(temporaryDirectory);
        }
    }

    private static ExportResult exportSpells(
            apC spellTable,
            JsonObject existing,
            Map<Integer, JsonObject> existingSpellById,
            Map<String, Properties> translations) {
        LinkedHashMap<Integer, ClassOutput> classes = createClasses();
        List<aNJ> spells = new ArrayList<>();
        spellTable.a(new aNJ(), row -> spells.add(snapshot(row)));

        ExportResult result = new ExportResult();
        Map<Integer, Integer> countsByClass = new TreeMap<>();
        for (int classId : PLAYABLE_CLASS_IDS) {
            countsByClass.put(classId, 0);
        }

        for (aNJ spell : spells) {
            int classId = spell.baq;
            ClassOutput classOutput = classes.get(classId);
            if (classOutput == null) {
                result.ignoredClassCounts.merge(classId, 1, Integer::sum);
                continue;
            }

            String category = categoryFor(spell);
            if (category == null) {
                continue;
            }

            JsonObject spellJson = buildSpell(
                    spell, category, existingSpellById.get(spell.p), translations, result);
            classOutput.spellArrays.get(category).add(spellJson);

            JsonObject unlock = new JsonObject();
            unlock.addProperty("idSort", Integer.toString(spell.chr));
            unlock.addProperty("levelUnlockSort", (int) spell.etm);
            classOutput.levelArrays.get(category).add(unlock);
            result.spellCount++;
            countsByClass.merge(classId, 1, Integer::sum);
            if (result.spellCount % 25 == 0) {
                System.out.println("Rendered " + result.spellCount + " playable spells...");
            }
        }

        for (Map.Entry<Integer, ClassOutput> entry : classes.entrySet()) {
            result.classes.add(entry.getValue().spellData);
            result.levelClasses.add(entry.getValue().levelData);
        }
        result.classCount = classes.size();
        result.spellCountsByClass.putAll(countsByClass);
        if (result.classCount != EXPECTED_CLASS_COUNT) {
            result.warnings.add("Expected " + EXPECTED_CLASS_COUNT + " playable classes, found " + result.classCount);
        }
        if (result.spellCount != EXPECTED_SPELL_COUNT) {
            result.warnings.add("Expected " + EXPECTED_SPELL_COUNT + " playable spells, found " + result.spellCount
                    + "; counts by class=" + countsByClass);
        }
        return result;
    }

    private static JsonObject buildSpell(
            aNJ spell,
            String category,
            JsonObject existing,
            Map<String, Properties> translations,
            ExportResult report) {
        JsonObject output = new JsonObject();
        output.addProperty("id", spell.p);
        output.addProperty("gfxId", spell.chr);
        output.add("name", localizedProperty(
                existing, "name", translations, "content.3." + spell.p, report, true));
        output.add("description", localizedProperty(
                existing, "description", translations, "content.4." + spell.p, report, false));
        addNumber(output, "PA", spell.etn);
        addNumber(output, "PW", spell.etr);
        addNumber(output, "PM", spell.etp);
        output.addProperty("NotLDV", !spell.etd);
        output.addProperty("POModifiable", spell.etI);
        output.addProperty("Ligne", spell.ete);
        addNumber(output, "PorteeMin", spell.etv);
        addNumber(output, "PorteeMax", spell.ett);
        int normalId = spell.ehs.length > 0 ? spell.ehs[0] : 0;
        int criticalId = spell.ehs.length > 1 ? spell.ehs[1] : 0;
        JsonObject normalTemplates = new JsonObject();
        JsonObject criticalTemplates = new JsonObject();
        JsonObject normalValues = new JsonObject();
        JsonObject criticalValues = new JsonObject();

        for (String language : LANGUAGES) {
            Properties properties = translations.get(language);
            BranchResult normal = renderBranch(
                    normalId, properties, language, report, spell.p, false, spell.ehs.length > 0);
            boolean criticalExpected = !category.equals("sortPassifs") && spell.ehs.length > 1;
            BranchResult critical = criticalExpected
                    ? renderBranch(criticalId, properties, language, report, spell.p, true, true)
                    : BranchResult.empty();
            normalTemplates.addProperty(language, normal.template);
            criticalTemplates.addProperty(language, critical.template);
            normalValues.add(language, normal.rle);
            criticalValues.add(language, critical.rle);
        }
        output.add("effect_normal", normalTemplates);
        output.add("effect_critical", criticalTemplates);
        output.add("normalEffect", normalValues);
        output.add("criticalEffect", criticalValues);

        if (existing != null && existing.has("urls")) {
            output.add("urls", existing.get("urls").deepCopy());
        }
        return output;
    }

    private static JsonElement localizedProperty(
            JsonObject existing,
            String property,
            Map<String, Properties> translations,
            String key,
            ExportResult report,
            boolean name) {
        JsonObject localized = new JsonObject();
        for (String language : LANGUAGES) {
            String value = translations.get(language).getProperty(key);
            if (value == null) {
                if (existing != null
                        && existing.has(property)
                        && existing.getAsJsonObject(property).has(language)) {
                    value = existing.getAsJsonObject(property).get(language).getAsString();
                    report.warnings.add("Missing current " + property + " translation " + key
                            + " (" + language + "); kept existing translation");
                } else {
                    value = "";
                    report.warnings.add("Missing " + property + " translation " + key + " (" + language + ")");
                    if (name) {
                        report.missingNameCount++;
                    } else {
                        report.missingDescriptionCount++;
                    }
                }
            }
            localized.addProperty(language, value);
        }
        return localized;
    }

    private static BranchResult renderBranch(
            int effectId,
            Properties properties,
            String language,
            ExportResult report,
            int spellId,
            boolean critical,
            boolean expected) {
        if (effectId <= 0) {
            if (expected) {
                report.missingEffectBranchCount++;
            }
            return BranchResult.empty();
        }

        installTranslation(language, properties);
        eZC effect = EFFECT_CACHE.computeIfAbsent(effectId, id -> bey.dej().AE(id));
        if (effect == null) {
            if (expected) {
                report.missingEffectBranchCount++;
                report.missingEffectDataBranchCount++;
                report.warnings.add("Missing effect " + effectId + " for spell " + spellId);
            }
            return BranchResult.empty();
        }

        List<String> rendered = new ArrayList<>(MAX_LEVEL + 1);
        String effectTemplate = properties.getProperty("content.33." + effectId);
        String actionTemplate = properties.getProperty("content.10." + effect.awM());
        if (effectTemplate == null && actionTemplate == null) {
            if (expected) {
                report.missingEffectBranchCount++;
                report.missingTextTemplateBranchCount++;
                report.warnings.add("Missing client text template for effect " + effectId
                        + " (action " + effect.awM() + ") on spell " + spellId + " (" + language + ")");
            }
            return BranchResult.empty();
        }

        for (int level = 0; level <= MAX_LEVEL; level++) {
            Object[] values = eYE.rzg.a(effect, level);
            String renderedText;
            eXZ context = new eYe(List.of(effect), 0, (short) level);
            if (effectTemplate != null) {
                renderedText = GROUP_RENDERER.a(
                        effect, effectTemplate, values, false, context);
            } else if (actionTemplate != null) {
                renderedText = ACTION_RENDERER.a(
                        effect, actionTemplate, values, false, context);
            } else {
                renderedText = "";
            }
            String text = normalizeText(renderedText, properties);
            rendered.add(text);
        }

        TemplateResult template = createTemplate(rendered);
        if (!template.stable) {
            report.levelDependentTextBranchCount++;
            report.warnings.add("Level-dependent " + (critical ? "critical" : "normal")
                    + " text stored in RLE for spell " + spellId + " effect " + effectId
                    + " (" + language + ")");
            return new BranchResult("${0}", compressFullText(rendered));
        }
        if (template.template.isEmpty()) {
            if (expected) {
                report.missingEffectBranchCount++;
                report.emptyRenderedEffectBranchCount++;
                report.warnings.add("No rendered " + (critical ? "critical" : "normal")
                        + " branch for spell " + spellId + " effect " + effectId + " (" + language + ")");
            }
        }
        return new BranchResult(template.template, template.rle);
    }

    private static TemplateResult createTemplate(List<String> rendered) {
        String first = rendered.get(0);
        Matcher firstMatcher = NUMBER.matcher(first);
        List<String> firstValues = new ArrayList<>();
        List<int[]> firstSpans = new ArrayList<>();
        while (firstMatcher.find()) {
            firstValues.add(firstMatcher.group());
            firstSpans.add(new int[]{firstMatcher.start(), firstMatcher.end()});
        }

        List<List<String>> valuesByLevel = new ArrayList<>(rendered.size());
        String firstShape = NUMBER.matcher(first).replaceAll("\u0001");
        for (String text : rendered) {
            String shape = NUMBER.matcher(text).replaceAll("\u0001");
            if (!shape.equals(firstShape)) {
                return TemplateResult.unstable();
            }
            Matcher matcher = NUMBER.matcher(text);
            List<String> values = new ArrayList<>();
            while (matcher.find()) {
                values.add(matcher.group());
            }
            if (values.size() != firstValues.size()) {
                return TemplateResult.unstable();
            }
            valuesByLevel.add(values);
        }

        List<Integer> dynamicIndexes = new ArrayList<>();
        for (int index = 0; index < firstValues.size(); index++) {
            String initial = valuesByLevel.get(0).get(index);
            for (List<String> values : valuesByLevel) {
                if (!initial.equals(values.get(index))) {
                    dynamicIndexes.add(index);
                    break;
                }
            }
        }

        String template = first;
        for (int token = firstSpans.size() - 1; token >= 0; token--) {
            int dynamicIndex = dynamicIndexes.indexOf(token);
            if (dynamicIndex < 0) {
                continue;
            }
            int[] span = firstSpans.get(token);
            template = template.substring(0, span[0])
                    + "${" + dynamicIndex + "}"
                    + template.substring(span[1]);
        }

        JsonArray rle = compressValues(valuesByLevel, dynamicIndexes);
        return new TemplateResult(template, rle, true);
    }

    private static JsonArray compressValues(
            List<List<String>> valuesByLevel,
            List<Integer> dynamicIndexes) {
        JsonArray result = new JsonArray();
        if (dynamicIndexes.isEmpty()) {
            return result;
        }

        List<String> current = valuesAt(valuesByLevel.get(0), dynamicIndexes);
        int start = 0;
        for (int level = 1; level < valuesByLevel.size(); level++) {
            List<String> next = valuesAt(valuesByLevel.get(level), dynamicIndexes);
            if (!current.equals(next)) {
                addRleEntry(result, current, start, level - 1);
                current = next;
                start = level;
            }
        }
        addRleEntry(result, current, start, valuesByLevel.size() - 1);
        return result;
    }

    private static JsonArray compressFullText(List<String> rendered) {
        List<List<String>> valuesByLevel = new ArrayList<>(rendered.size());
        for (String text : rendered) {
            valuesByLevel.add(List.of(text));
        }
        return compressValues(valuesByLevel, List.of(0));
    }

    private static List<String> valuesAt(List<String> values, List<Integer> indexes) {
        List<String> selected = new ArrayList<>(indexes.size());
        for (int index : indexes) {
            selected.add(values.get(index));
        }
        return selected;
    }

    private static void addRleEntry(JsonArray output, List<String> values, int start, int end) {
        JsonArray entry = new JsonArray();
        JsonArray valueArray = new JsonArray();
        values.forEach(valueArray::add);
        entry.add(valueArray);
        entry.add(Integer.toString(start));
        entry.add(Integer.toString(end));
        output.add(entry);
    }

    private static String normalizeText(String input, Properties properties) {
        String text = input.replace("[glyph]", "{glyph}");
        Matcher element = Pattern.compile("\\[el(\\d+)]").matcher(text);
        StringBuffer elements = new StringBuffer();
        while (element.find()) {
            String replacement = elementName(element.group(1));
            element.appendReplacement(elements, Matcher.quoteReplacement(replacement));
        }
        element.appendTail(elements);
        text = elements.toString();
        Matcher matcher = AREA_TOKEN.matcher(text);
        StringBuffer output = new StringBuffer();
        while (matcher.find()) {
            String localized = properties.getProperty("content.6." + matcher.group(1));
            String replacement = localized == null ? matcher.group() : localized;
            matcher.appendReplacement(output, Matcher.quoteReplacement(replacement));
        }
        matcher.appendTail(output);
        return output.toString();
    }

    private static String elementName(String value) {
        try {
            eZv element = eZv.fa(Byte.parseByte(value));
            return element == null ? "[el" + value + "]" : "{" + element.name() + "}";
        } catch (NumberFormatException error) {
            return "[el" + value + "]";
        }
    }

    private static String categoryFor(aNJ spell) {
        if (spell.etD == 0 && spell.ety >= 1 && spell.ety <= 4) {
            switch (spell.ety) {
                case 1:
                    return "feu";
                case 2:
                    return "eau";
                case 3:
                    return "terre";
                case 4:
                    return "air";
                default:
                    return null;
            }

        }
        if (spell.etD == 0 && spell.ety == 9) {
            return "sortActifs";
        }
        if (spell.etD == 2 && spell.ety == 9) {
            return "sortPassifs";
        }
        return null;
    }

    private static aNJ snapshot(aNJ source) {
        aNJ copy = new aNJ();
        copy.p = source.p;
        copy.chr = source.chr;
        copy.baq = source.baq;
        copy.aYl = source.aYl;
        copy.etd = source.etd;
        copy.ete = source.ete;
        copy.etm = source.etm;
        copy.etn = source.etn;
        copy.etp = source.etp;
        copy.etr = source.etr;
        copy.ett = source.ett;
        copy.etv = source.etv;
        copy.etD = source.etD;
        copy.etI = source.etI;
        copy.ety = source.ety;
        copy.ehs = source.ehs == null ? new int[0] : source.ehs.clone();
        return copy;
    }

    private static LinkedHashMap<Integer, ClassOutput> createClasses() {
        LinkedHashMap<Integer, ClassOutput> result = new LinkedHashMap<>();
        for (int classId : PLAYABLE_CLASS_IDS) {
            result.put(classId, new ClassOutput(classId));
        }
        return result;
    }

    private static Map<Integer, JsonObject> indexExistingSpells(JsonObject root) {
        Map<Integer, JsonObject> result = new HashMap<>();
        for (JsonElement classElement : root.getAsJsonArray("classes")) {
            JsonObject classObject = classElement.getAsJsonObject();
            JsonObject elements = classObject.getAsJsonObject("sortElementaires");
            for (String category : ELEMENT_NAMES) {
                indexSpellArray(elements.getAsJsonArray(category), result);
            }
            indexSpellArray(classObject.getAsJsonArray("sortActifs"), result);
            indexSpellArray(classObject.getAsJsonArray("sortPassifs"), result);
        }
        return result;
    }

    private static void indexSpellArray(JsonArray array, Map<Integer, JsonObject> target) {
        for (JsonElement element : array) {
            JsonObject spell = element.getAsJsonObject();
            target.put(spell.get("id").getAsInt(), spell);
        }
    }

    private static Map<String, Properties> loadTranslations(Path wakfuRoot) throws IOException {
        Map<String, Properties> result = new LinkedHashMap<>();
        Path i18nRoot = wakfuRoot.resolve("contents").resolve("i18n");
        for (String language : LANGUAGES) {
            Path archive = i18nRoot.resolve("i18n_" + language + ".jar");
            Properties properties = new Properties();
            try (ZipFile zip = new ZipFile(archive.toFile())) {
                ZipEntry entry = zip.stream()
                        .filter(candidate -> candidate.getName().endsWith("texts_" + language + ".properties"))
                        .findFirst()
                        .orElseThrow(() -> new IOException("Missing text table in " + archive));
                try (InputStream input = zip.getInputStream(entry);
                     InputStreamReader reader = new InputStreamReader(input, StandardCharsets.UTF_8)) {
                    properties.load(reader);
                }
            }
            result.put(language, properties);
        }
        return result;
    }

    private static Path extractBdata(Path wakfuRoot, String tableId, Path temporaryDirectory)
            throws IOException {
        Path archive = wakfuRoot.resolve("contents").resolve("bdata").resolve(tableId + ".jar");
        Path output = temporaryDirectory.resolve(tableId + ".bin");
        try (ZipFile zip = new ZipFile(archive.toFile())) {
            ZipEntry entry = zip.getEntry(tableId + ".bin");
            if (entry == null) {
                throw new IOException("Missing " + tableId + ".bin in " + archive);
            }
            try (InputStream input = zip.getInputStream(entry)) {
                Files.copy(input, output, StandardCopyOption.REPLACE_EXISTING);
            }
        }
        return output;
    }

    private static void installEffectSource(apC effectTable) {
        bey.dej().a(id -> {
            aNO effect = new aNO();
            return effectTable.a(id, effect) ? effect : null;
        });
    }

    private static void installGroupTable(apC groupTable) {
        bSm manager = new bSm();
        fCU.a(manager);
        try {
            Constructor<?> constructor = bcn.class.getDeclaredConstructor(bcm.class, bSm.class);
            constructor.setAccessible(true);
            @SuppressWarnings("unchecked")
            apI<aLl> loader = (apI<aLl>) constructor.newInstance(bcm.dcY(), manager);
            groupTable.a(new aLl(), loader);
        } catch (ReflectiveOperationException error) {
            throw new IllegalStateException("Could not initialize the client's effect-group table", error);
        }
    }

    private static void installClientRenderer() {
        eXX.rvA = 33;
        eXX.rvz = 10;
        eXX.rvu = "{PL}";
        eXX.rvw = aHf::new;
        eXX.rvx = (eYz) Proxy.newProxyInstance(
                eYz.class.getClassLoader(),
                new Class<?>[]{eYz.class},
                (proxy, method, args) -> {
                    String name = method.getName();
                    if ("toString".equals(name)) {
                        return "Gearfu effect placeholder renderer";
                    }
                    if ("hashCode".equals(name)) {
                        return System.identityHashCode(proxy);
                    }
                    if ("equals".equals(name)) {
                        return proxy == args[0];
                    }
                    if ("a".equals(name) && args != null && args.length == 2
                            && args[0] instanceof aHf && args[1] instanceof eZv) {
                        aHf builder = (aHf) args[0];
                        builder.c("{" + ((eZv) args[1]).name() + "}");
                        return builder;
                    }
                    if ("b".equals(name) && args != null && args.length == 2
                            && args[0] instanceof aHf && args[1] instanceof String) {
                        aHf builder = (aHf) args[0];
                        builder.c(args[1].toString());
                        return builder;
                    }
                    if ("c".equals(name) && args != null && args.length == 1
                            && args[0] instanceof ani) {
                        RENDER_WARNINGS.add("Area token represented by placeholder {area}");
                        return "{area}";
                    }
                    return defaultValue(method.getReturnType());
                });
    }

    private static Object defaultValue(Class<?> type) {
        if (type == boolean.class) {
            return false;
        }
        if (type == byte.class) {
            return (byte) 0;
        }
        if (type == short.class) {
            return (short) 0;
        }
        if (type == int.class) {
            return 0;
        }
        if (type == long.class) {
            return 0L;
        }
        if (type == float.class) {
            return 0f;
        }
        if (type == double.class) {
            return 0d;
        }
        if (type == char.class) {
            return '\0';
        }
        if (type == java.util.Optional.class) {
            return java.util.Optional.empty();
        }
        return null;
    }

    private static void installTranslation(String language, Properties properties) {
        MU cached = TRANSLATORS.get(language);
        if (cached != null) {
            eXX.itc = cached;
            return;
        }
        try {
            MR gameLanguage = MR.cW(language);
            MU translator = new MU();

            Field languageField = MU.class.getDeclaredField("aXv");
            languageField.setAccessible(true);
            languageField.set(translator, gameLanguage);

            Field languageSetField = MP.class.getDeclaredField("aTK");
            languageSetField.setAccessible(true);
            @SuppressWarnings("unchecked")
            EnumSet<MR> languages = (EnumSet<MR>) languageSetField.get(translator);
            languages.add(gameLanguage);

            Map<String, String> values = new HashMap<>();
            for (String key : properties.stringPropertyNames()) {
                if (key.startsWith("content.")) {
                    values.put(key, properties.getProperty(key));
                }
            }
            Field translationsField = MP.class.getDeclaredField("aTL");
            translationsField.setAccessible(true);
            @SuppressWarnings("unchecked")
            EnumMap<MR, Map<String, String>> translations =
                    (EnumMap<MR, Map<String, String>>) translationsField.get(translator);
            translations.put(gameLanguage, values);
            eXX.itc = translator;
            TRANSLATORS.put(language, translator);
        } catch (ReflectiveOperationException error) {
            throw new IllegalStateException("Could not initialize the client's translation table", error);
        }
    }

    private static JsonObject readGzipJson(Path path) throws IOException {
        try (InputStream input = new GZIPInputStream(Files.newInputStream(path));
             InputStreamReader reader = new InputStreamReader(input, StandardCharsets.UTF_8)) {
            return JsonParser.parseReader(reader).getAsJsonObject();
        }
    }

    private static void writeGzipJson(Path path, JsonElement json) throws IOException {
        try (GZIPOutputStream output = new GZIPOutputStream(Files.newOutputStream(path));
             OutputStreamWriter writer = new OutputStreamWriter(output, StandardCharsets.UTF_8)) {
            GSON.toJson(json, writer);
        }
    }

    private static void addNumber(JsonObject object, String key, float value) {
        if (!Float.isFinite(value)) {
            throw new IllegalArgumentException("Invalid numeric value for " + key + ": " + value);
        }
        if (value == Math.rint(value)) {
            object.addProperty(key, (long) value);
        } else {
            object.addProperty(key, value);
        }
    }

    private static final class ClassOutput {
        private final JsonObject spellData = new JsonObject();
        private final JsonObject levelData = new JsonObject();
        private final Map<String, JsonArray> spellArrays = new HashMap<>();
        private final Map<String, JsonArray> levelArrays = new HashMap<>();

        private ClassOutput(int classId) {
            spellData.addProperty("idClasse", classId);
            JsonObject elements = new JsonObject();
            JsonObject levelElements = new JsonObject();
            for (String category : ELEMENT_NAMES) {
                JsonArray spells = new JsonArray();
                JsonArray levels = new JsonArray();
                elements.add(category, spells);
                levelElements.add(category, levels);
                spellArrays.put(category, spells);
                levelArrays.put(category, levels);
            }
            spellData.add("sortElementaires", elements);
            levelData.addProperty("idClasse", classId);
            levelData.add("sortElementaires", levelElements);

            for (String category : new String[]{"sortActifs", "sortPassifs"}) {
                JsonArray spells = new JsonArray();
                JsonArray levels = new JsonArray();
                spellData.add(category, spells);
                levelData.add(category, levels);
                spellArrays.put(category, spells);
                levelArrays.put(category, levels);
            }
        }
    }

    private static final class ExportResult {
        private final JsonArray classes = new JsonArray();
        private final JsonArray levelClasses = new JsonArray();
        private final List<String> warnings = new ArrayList<>();
        private final Map<Integer, Integer> ignoredClassCounts = new TreeMap<>();
        private final Map<Integer, Integer> spellCountsByClass = new TreeMap<>();
        private int spellCount;
        private int classCount;
        private int missingNameCount;
        private int missingDescriptionCount;
        private int missingEffectBranchCount;
        private int missingEffectDataBranchCount;
        private int missingTextTemplateBranchCount;
        private int emptyRenderedEffectBranchCount;
        private int levelDependentTextBranchCount;
    }

    private static final class BranchResult {
        private final String template;
        private final JsonArray rle;

        private BranchResult(String template, JsonArray rle) {
            this.template = template;
            this.rle = rle;
        }

        private static BranchResult empty() {
            return new BranchResult("", new JsonArray());
        }
    }

    private static final class TemplateResult {
        private final String template;
        private final JsonArray rle;
        private final boolean stable;

        private TemplateResult(String template, JsonArray rle, boolean stable) {
            this.template = template;
            this.rle = rle;
            this.stable = stable;
        }

        private static TemplateResult unstable() {
            return new TemplateResult("", new JsonArray(), false);
        }
    }
}
