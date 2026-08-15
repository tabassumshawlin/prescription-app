package com.prescription.config;

import com.prescription.model.*;
import com.prescription.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Component
public class DataLoader implements CommandLineRunner {

    @Autowired
    private BrandRepository brandRepo;
    @Autowired
    private ManufacturerRepository manufacturerRepo;
    @Autowired
    private DosageFormRepository dosageFormRepo;
    @Autowired
    private IndicationRepository indicationRepo;
    @Autowired
    private DrugClassRepository drugClassRepo;

    private Map<String, Manufacturer> manufacturerMap = new HashMap<>();
    private Map<String, DosageForm> dosageFormMap = new HashMap<>();

    @Override
    public void run(String... args) throws Exception {
        if (brandRepo.count() > 1000) {
            System.out.println("📊 Data already loaded. Skipping...");
            return;
        }

        System.out.println("📊 Loading reference data...");
        loadReferenceData();
        System.out.println("📊 Loading brands...");
        loadBrands();
        System.out.println("✅ All data loaded successfully!");
    }

    private void loadReferenceData() {
        // Load manufacturers - map by name (lowercase)
        loadCSV("/data/manufacturer.csv", (cols) -> {
            if (cols.length > 1) {
                try {
                    Manufacturer m = new Manufacturer();
                    m.setId(cols[0].trim());
                    m.setName(cols[1].trim());
                    if (cols.length > 2)
                        m.setSlug(cols[2].trim());
                    if (cols.length > 3)
                        m.setGenericsCount(parseInt(cols[3].trim()));
                    if (cols.length > 4)
                        m.setBrandNamesCount(parseInt(cols[4].trim()));
                    manufacturerRepo.save(m);
                    // Store by lowercase name for lookup
                    manufacturerMap.put(m.getName().toLowerCase(), m);
                } catch (Exception e) {
                    System.err.println("Error loading manufacturer: " + e.getMessage());
                }
            }
        });

        // Load dosage forms - map by name (lowercase)
        loadCSV("/data/dosage form.csv", (cols) -> {
            if (cols.length > 1) {
                try {
                    DosageForm df = new DosageForm();
                    df.setId(cols[0].trim());
                    df.setName(cols[1].trim());
                    if (cols.length > 2)
                        df.setSlug(cols[2].trim());
                    if (cols.length > 3)
                        df.setBrandNamesCount(parseInt(cols[3].trim()));
                    dosageFormRepo.save(df);
                    // Store by lowercase name for lookup
                    dosageFormMap.put(df.getName().toLowerCase(), df);
                } catch (Exception e) {
                    System.err.println("Error loading dosage form: " + e.getMessage());
                }
            }
        });

        // Load indications (optional)
        loadCSV("/data/indication.csv", (cols) -> {
            if (cols.length > 1) {
                try {
                    Indication ind = new Indication();
                    ind.setId(cols[0].trim());
                    ind.setName(cols[1].trim());
                    if (cols.length > 2)
                        ind.setSlug(cols[2].trim());
                    if (cols.length > 3)
                        ind.setGenericsCount(parseInt(cols[3].trim()));
                    indicationRepo.save(ind);
                } catch (Exception e) {
                    System.err.println("Error loading indication: " + e.getMessage());
                }
            }
        });

        // Load drug classes (optional)
        loadCSV("/data/drug class.csv", (cols) -> {
            if (cols.length > 1) {
                try {
                    DrugClass dc = new DrugClass();
                    dc.setId(cols[0].trim());
                    dc.setName(cols[1].trim());
                    if (cols.length > 2)
                        dc.setSlug(cols[2].trim());
                    if (cols.length > 3)
                        dc.setGenericsCount(parseInt(cols[3].trim()));
                    drugClassRepo.save(dc);
                } catch (Exception e) {
                    System.err.println("Error loading drug class: " + e.getMessage());
                }
            }
        });

        System.out.println("   Reference data loaded: " +
                manufacturerMap.size() + " manufacturers, " +
                dosageFormMap.size() + " dosage forms");
    }

    private void loadBrands() {
        loadCSV("/data/medicine.csv", (cols) -> {
            if (cols.length < 2)
                return;
            try {
                Brand b = new Brand();

                // Column mapping:
                // 0: brand id
                // 1: brand name
                // 2: type (allopathic/herbal)
                // 3: slug
                // 4: dosage form (name)
                // 5: generic (skip)
                // 6: strength
                // 7: manufacturer (name)
                // 8: package container (contains price info)
                // 9: package size

                b.setId(cols[0].trim());
                b.setBrandName(cols[1].trim());
                if (cols.length > 2)
                    b.setType(cols[2].trim());
                if (cols.length > 3)
                    b.setSlug(cols[3].trim());
                if (cols.length > 6)
                    b.setStrength(cols[6].trim());
                if (cols.length > 8)
                    b.setPackageContainer(cols[8].trim());
                if (cols.length > 9)
                    b.setPackageSize(cols[9].trim());

                // Extract price from package container
                String price = "";
                if (cols.length > 8) {
                    String container = cols[8].trim();
                    // Try to extract price using regex
                    java.util.regex.Pattern p = java.util.regex.Pattern.compile("(\\d+\\.?\\d*\\s*(Tk|BDT|৳))");
                    java.util.regex.Matcher m = p.matcher(container);
                    if (m.find()) {
                        price = m.group(1);
                    } else {
                        // Try to find any number that looks like a price
                        java.util.regex.Pattern p2 = java.util.regex.Pattern.compile("(\\d+\\.?\\d{2})");
                        java.util.regex.Matcher m2 = p2.matcher(container);
                        if (m2.find()) {
                            price = "৳ " + m2.group(1);
                        }
                    }
                }
                b.setUnitPrice(price);

                // Dosage form - match by name
                if (cols.length > 4) {
                    String dfName = cols[4].trim();
                    if (!dfName.isEmpty() && dosageFormMap.containsKey(dfName.toLowerCase())) {
                        b.setDosageForm(dosageFormMap.get(dfName.toLowerCase()));
                    }
                }

                // Manufacturer - match by name
                if (cols.length > 7) {
                    String manName = cols[7].trim();
                    if (!manName.isEmpty() && manufacturerMap.containsKey(manName.toLowerCase())) {
                        b.setManufacturer(manufacturerMap.get(manName.toLowerCase()));
                    }
                }

                b.setSearchKey((b.getBrandName() + " " + b.getStrength()).toLowerCase());
                brandRepo.save(b);

            } catch (Exception e) {
                System.err.println("Error loading brand: " + e.getMessage());
            }
        });
    }

    private void loadCSV(String filePath, CSVProcessor processor) {
        try {
            InputStream is = getClass().getResourceAsStream(filePath);
            if (is == null) {
                System.err.println("⚠️ " + filePath + " not found");
                return;
            }
            BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8));
            String line;
            boolean isFirstLine = true;
            int lineNumber = 0;
            while ((line = reader.readLine()) != null) {
                lineNumber++;
                if (isFirstLine) {
                    isFirstLine = false;
                    continue;
                }
                // Handle quoted fields properly
                String[] cols = parseCSVLine(line);
                try {
                    processor.process(cols);
                } catch (Exception e) {
                    System.err.println("Error processing line " + lineNumber + ": " + e.getMessage());
                }
            }
            reader.close();
        } catch (Exception e) {
            System.err.println("Error loading " + filePath + ": " + e.getMessage());
        }
    }

    // Parse CSV line handling quoted fields
    private String[] parseCSVLine(String line) {
        List<String> result = new ArrayList<>();
        boolean inQuotes = false;
        StringBuilder current = new StringBuilder();

        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                inQuotes = !inQuotes;
            } else if (c == ',' && !inQuotes) {
                result.add(current.toString().trim());
                current = new StringBuilder();
            } else {
                current.append(c);
            }
        }
        result.add(current.toString().trim());
        return result.toArray(new String[0]);
    }

    private Integer parseInt(String s) {
        try {
            if (s == null || s.trim().isEmpty())
                return null;
            return Integer.parseInt(s.trim());
        } catch (Exception e) {
            return null;
        }
    }

    interface CSVProcessor {
        void process(String[] cols);
    }
}