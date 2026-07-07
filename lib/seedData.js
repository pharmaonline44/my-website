// Deterministic sample catalogue used to seed MongoDB on first API hit.
// Realistic Indian pharma brands / molecules across 3 distribution firms.

export const FIRMS = ['Prakash Medical Agency', 'Prakash Pharma Distributors', 'Prakash Healthcare'];

const DOSAGE = ['Tablet', 'Capsule', 'Syrup', 'Injection', 'Cream', 'Ointment', 'Drops', 'Suspension'];

export const SAMPLE_PRODUCTS = [
  // Abbott
  { name: 'Digene Gel 200ml', company: 'Abbott', salt: 'Magnesium Hydroxide + Aluminium Hydroxide + Simethicone', pack: '200 ml', dosage_form: 'Syrup', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Thyronorm 50mcg', company: 'Abbott', salt: 'Thyroxine Sodium', pack: '100 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Duphalac Syrup 200ml', company: 'Abbott', salt: 'Lactulose', pack: '200 ml', dosage_form: 'Syrup', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Udiliv 300mg', company: 'Abbott', salt: 'Ursodeoxycholic Acid', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: false },
  { name: 'Cremaffin Plus 225ml', company: 'Abbott', salt: 'Milk of Magnesia + Liquid Paraffin + Sodium Picosulfate', pack: '225 ml', dosage_form: 'Syrup', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },

  // Torrent
  { name: 'Shelcal 500mg', company: 'Torrent', salt: 'Calcium Carbonate + Vitamin D3', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: true },
  { name: 'Chymoral Forte', company: 'Torrent', salt: 'Trypsin + Chymotrypsin', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: true },
  { name: 'Nikoran 5mg', company: 'Torrent', salt: 'Nicorandil', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: true },
  { name: 'Dilzem 30mg', company: 'Torrent', salt: 'Diltiazem', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: false },

  // Mankind
  { name: 'Unwanted 72', company: 'Mankind', salt: 'Levonorgestrel', pack: '1 Tablet', dosage_form: 'Tablet', firm: 'Prakash Healthcare', business_type: 'Semi Wholesale', available: true },
  { name: 'Dexorange Syrup 200ml', company: 'Mankind', salt: 'Ferric Ammonium Citrate + Cyanocobalamin + Folic Acid', pack: '200 ml', dosage_form: 'Syrup', firm: 'Prakash Healthcare', business_type: 'Semi Wholesale', available: true },
  { name: 'Gudcef 200mg', company: 'Mankind', salt: 'Cefixime', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Healthcare', business_type: 'Semi Wholesale', available: true },
  { name: 'Prega News', company: 'Mankind', salt: 'HCG Test Kit', pack: '1 Kit', dosage_form: 'Drops', firm: 'Prakash Healthcare', business_type: 'Semi Wholesale', available: true },
  { name: 'Manforce Stay Long Gel', company: 'Mankind', salt: 'Lidocaine', pack: '8 gm', dosage_form: 'Cream', firm: 'Prakash Healthcare', business_type: 'Semi Wholesale', available: true },

  // Aristo
  { name: 'Monocef 1gm Injection', company: 'Aristo', salt: 'Ceftriaxone', pack: '1 Vial', dosage_form: 'Injection', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: true },
  { name: 'Ondem MD 4', company: 'Aristo', salt: 'Ondansetron', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: true },
  { name: 'Aciloc 150', company: 'Aristo', salt: 'Ranitidine', pack: '30 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: false },

  // Micro Labs
  { name: 'Dolo 650', company: 'Micro Labs', salt: 'Paracetamol', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Amlokind AT', company: 'Micro Labs', salt: 'Amlodipine + Atenolol', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Bandy Plus', company: 'Micro Labs', salt: 'Albendazole + Ivermectin', pack: '1 Tablet', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Semi Wholesale', available: true },

  // JB Chemicals
  { name: 'Rantac 150', company: 'JB Chemicals', salt: 'Ranitidine', pack: '30 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: true },
  { name: 'Metrogyl 400', company: 'JB Chemicals', salt: 'Metronidazole', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: true },
  { name: 'Nicardia Retard 20', company: 'JB Chemicals', salt: 'Nifedipine', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: false },

  // Wallace
  { name: 'Xevor 5', company: 'Wallace Pharma', salt: 'Levocetirizine', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Healthcare', business_type: 'Semi Wholesale', available: true },
  { name: 'Beplex Forte', company: 'Wallace Pharma', salt: 'Vitamin B Complex', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Healthcare', business_type: 'Semi Wholesale', available: true },

  // Alkem
  { name: 'Clavam 625', company: 'Alkem', salt: 'Amoxicillin + Clavulanic Acid', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Taxim-O 200', company: 'Alkem', salt: 'Cefixime', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Pan 40', company: 'Alkem', salt: 'Pantoprazole', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Pan D', company: 'Alkem', salt: 'Pantoprazole + Domperidone', pack: '15 Capsules', dosage_form: 'Capsule', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'A to Z NS', company: 'Alkem', salt: 'Multivitamin + Multimineral', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: false },

  // Emcure
  { name: 'Zoryl M2', company: 'Emcure', salt: 'Glimepiride + Metformin', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: true },
  { name: 'Asthalin Inhaler', company: 'Cipla', salt: 'Salbutamol', pack: '200 MDI', dosage_form: 'Injection', firm: 'Prakash Pharma Distributors', business_type: 'Semi Wholesale', available: true },
  { name: 'Orofer XT', company: 'Emcure', salt: 'Ferrous Ascorbate + Folic Acid', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: true },

  // Glenmark
  { name: 'Telma 40', company: 'Glenmark', salt: 'Telmisartan', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Healthcare', business_type: 'Authorized Stockist', available: true },
  { name: 'Telma H', company: 'Glenmark', salt: 'Telmisartan + Hydrochlorothiazide', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Healthcare', business_type: 'Authorized Stockist', available: true },
  { name: 'Ascoril LS Syrup', company: 'Glenmark', salt: 'Ambroxol + Levosalbutamol + Guaifenesin', pack: '100 ml', dosage_form: 'Syrup', firm: 'Prakash Healthcare', business_type: 'Authorized Stockist', available: true },
  { name: 'Candid B Cream', company: 'Glenmark', salt: 'Clotrimazole + Beclomethasone', pack: '20 gm', dosage_form: 'Cream', firm: 'Prakash Healthcare', business_type: 'Authorized Stockist', available: true },
  { name: 'Candid Mouth Paint', company: 'Glenmark', salt: 'Clotrimazole', pack: '15 ml', dosage_form: 'Drops', firm: 'Prakash Healthcare', business_type: 'Authorized Stockist', available: false },

  // Himalaya
  { name: 'Liv 52 DS', company: 'Himalaya', salt: 'Herbal Hepatoprotective', pack: '60 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Semi Wholesale', available: true },
  { name: 'Septilin Tablet', company: 'Himalaya', salt: 'Immunomodulator Herbal', pack: '60 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Semi Wholesale', available: true },
  { name: 'Bonnisan Drops', company: 'Himalaya', salt: 'Ayurvedic Digestive', pack: '30 ml', dosage_form: 'Drops', firm: 'Prakash Medical Agency', business_type: 'Semi Wholesale', available: true },

  // Cipla / Sun / Others
  { name: 'Zerodol SP', company: 'Ipca Labs', salt: 'Aceclofenac + Paracetamol + Serratiopeptidase', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Authorized Stockist', available: true },
  { name: 'Hifenac P', company: 'Intas', salt: 'Aceclofenac + Paracetamol', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Semi Wholesale', available: true },
  { name: 'Combiflam', company: 'Sanofi', salt: 'Ibuprofen + Paracetamol', pack: '20 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Semi Wholesale', available: true },
  { name: 'Volini Spray 55g', company: 'Sun Pharma', salt: 'Diclofenac + Methyl Salicylate', pack: '55 gm', dosage_form: 'Cream', firm: 'Prakash Medical Agency', business_type: 'Semi Wholesale', available: true },
  { name: 'Betnesol N Drops', company: 'GSK', salt: 'Betamethasone + Neomycin', pack: '5 ml', dosage_form: 'Drops', firm: 'Prakash Healthcare', business_type: 'Authorized Stockist', available: true },
  { name: 'Otrivin Nasal Drops', company: 'GSK', salt: 'Xylometazoline', pack: '10 ml', dosage_form: 'Drops', firm: 'Prakash Healthcare', business_type: 'Authorized Stockist', available: true },
  { name: 'Augmentin 625 Duo', company: 'GSK', salt: 'Amoxicillin + Clavulanic Acid', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Healthcare', business_type: 'Authorized Stockist', available: true },
  { name: 'Crocin Advance', company: 'GSK', salt: 'Paracetamol', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Healthcare', business_type: 'Authorized Stockist', available: true },
  { name: 'Eno Regular', company: 'GSK', salt: 'Sodium Bicarbonate + Citric Acid', pack: '5 gm', dosage_form: 'Suspension', firm: 'Prakash Healthcare', business_type: 'Authorized Stockist', available: true },

  // Cipla staples
  { name: 'Azee 500', company: 'Cipla', salt: 'Azithromycin', pack: '5 Tablets', dosage_form: 'Tablet', firm: 'Prakash Pharma Distributors', business_type: 'Semi Wholesale', available: true },
  { name: 'Novamox 500', company: 'Cipla', salt: 'Amoxicillin', pack: '10 Capsules', dosage_form: 'Capsule', firm: 'Prakash Pharma Distributors', business_type: 'Semi Wholesale', available: true },
  { name: 'Foracort 200 Inhaler', company: 'Cipla', salt: 'Formoterol + Budesonide', pack: '120 MDI', dosage_form: 'Injection', firm: 'Prakash Pharma Distributors', business_type: 'Semi Wholesale', available: false },
  { name: 'Budecort Respules 0.5mg', company: 'Cipla', salt: 'Budesonide', pack: '5 Respules', dosage_form: 'Injection', firm: 'Prakash Pharma Distributors', business_type: 'Semi Wholesale', available: true },

  // Sun Pharma
  { name: 'Rosuvas 10', company: 'Sun Pharma', salt: 'Rosuvastatin', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Volibo 0.3', company: 'Sun Pharma', salt: 'Voglibose', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Rablet D', company: 'Lupin', salt: 'Rabeprazole + Domperidone', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },
  { name: 'Gluconorm G2', company: 'Lupin', salt: 'Glimepiride + Metformin', pack: '15 Tablets', dosage_form: 'Tablet', firm: 'Prakash Medical Agency', business_type: 'Authorized Stockist', available: true },

  // Zydus
  { name: 'Atorva 20', company: 'Zydus Cadila', salt: 'Atorvastatin', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Healthcare', business_type: 'Semi Wholesale', available: true },
  { name: 'Skinlite Cream', company: 'Zydus Cadila', salt: 'Hydroquinone + Mometasone + Tretinoin', pack: '15 gm', dosage_form: 'Cream', firm: 'Prakash Healthcare', business_type: 'Semi Wholesale', available: true },
  { name: 'Deriphyllin Retard 150', company: 'Zydus Cadila', salt: 'Etophylline + Theophylline', pack: '10 Tablets', dosage_form: 'Tablet', firm: 'Prakash Healthcare', business_type: 'Semi Wholesale', available: false },
];

export const norm = (s) => (s || '').toString().toLowerCase().trim();
