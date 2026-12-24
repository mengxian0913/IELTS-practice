(function registerReadingExamManifest(global) {
  'use strict';
  const PATH_ROOT = {
  "reading": "reading/",
  "listening": "ListeningPractice/"
};
  const manifest = {
  "p1-high-01": {
    "examId": "p1-high-01",
    "dataKey": "p1-high-01",
    "script": "./p1-high-01.js",
    "title": "A Brief History of Tea",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-01/",
    "filename": "p1-high-01.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-01.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b011.new-005.a-brief-history-of-tea",
    "questionTypes": [
      "heading-matching",
      "matching-features"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p1-low-02": {
    "examId": "p1-low-02",
    "dataKey": "p1-low-02",
    "script": "./p1-low-02.js",
    "title": "Maori Fish Hooks",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-02/",
    "filename": "p1-low-02.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-02.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-high-03": {
    "examId": "p3-high-03",
    "dataKey": "p3-high-03",
    "script": "./p3-high-03.js",
    "title": "What makes a musical expert_",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-high-03/",
    "filename": "p3-high-03.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-03.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-015.musical-expert",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p3-high-04": {
    "examId": "p3-high-04",
    "dataKey": "p3-high-04",
    "script": "./p3-high-04.js",
    "title": "Yawning",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 5,
    "path": "reading/P3/p3-high-04/",
    "filename": "p3-high-04.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-04.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p3-068.yawning",
    "questionTypes": [
      "summary-completion",
      "multiple-choice",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-high-05": {
    "examId": "p1-high-05",
    "dataKey": "p1-high-05",
    "script": "./p1-high-05.js",
    "title": "Katherine Mansfield",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2,
    "path": "reading/P1/p1-high-05/",
    "filename": "p1-high-05.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-05.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-006.katherine-mansfield",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-06": {
    "examId": "p2-low-06",
    "dataKey": "p2-low-06",
    "script": "./p2-low-06.js",
    "title": "Biomimicry",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-06/",
    "filename": "p2-low-06.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-06.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-052.biomimicry",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-07": {
    "examId": "p3-low-07",
    "dataKey": "p3-low-07",
    "script": "./p3-low-07.js",
    "title": "Star Performers",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-07/",
    "filename": "p3-low-07.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-07.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-038.star-performers",
    "questionTypes": [
      "matching-information",
      "short-answer",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "short-answer": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-low-08": {
    "examId": "p2-low-08",
    "dataKey": "p2-low-08",
    "script": "./p2-low-08.js",
    "title": "How the Petri dish supports scientific advances",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-08/",
    "filename": "p2-low-08.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-08.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-09": {
    "examId": "p2-high-09",
    "dataKey": "p2-high-09",
    "script": "./p2-high-09.js",
    "title": "Early Approaches to Organisational Design",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P2/p2-high-09/",
    "filename": "p2-high-09.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-09.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-029.organisational-design",
    "questionTypes": [
      "multiple-choice",
      "matching-features"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "choice_set"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-medium-10": {
    "examId": "p2-medium-10",
    "dataKey": "p2-medium-10",
    "script": "./p2-medium-10.js",
    "title": "A study of western celebrity",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-10/",
    "filename": "p2-medium-10.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-10.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-017.western-celebrity",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-11": {
    "examId": "p1-low-11",
    "dataKey": "p1-low-11",
    "script": "./p1-low-11.js",
    "title": "Bovids",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P1/p1-low-11/",
    "filename": "p1-low-11.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-11.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "multiple-choice",
      "matching-features",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-12": {
    "examId": "p3-low-12",
    "dataKey": "p3-low-12",
    "script": "./p3-low-12.js",
    "title": "Humanities and the health professional",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-12/",
    "filename": "p3-low-12.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-12.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "yes-no-not-given",
      "multiple-choice",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    }
  },
  "p1-low-13": {
    "examId": "p1-low-13",
    "dataKey": "p1-low-13",
    "script": "./p1-low-13.js",
    "title": "Report on a university drama project",
    "category": "P1",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": null,
    "path": "reading/P1/p1-low-13/",
    "filename": "p1-low-13.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-13.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "diagram-labelling",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "diagram-labelling": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-high-14": {
    "examId": "p2-high-14",
    "dataKey": "p2-high-14",
    "script": "./p2-high-14.js",
    "title": "Should space be explored by robots or by humans",
    "category": "P2",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": null,
    "path": "reading/P2/p2-high-14/",
    "filename": "p2-high-14.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-14.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "heading-matching",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-high-15": {
    "examId": "p3-high-15",
    "dataKey": "p3-high-15",
    "script": "./p3-high-15.js",
    "title": "Whale Culture",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 5,
    "path": "reading/P3/p3-high-15/",
    "filename": "p3-high-15.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-15.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-033.whale-culture",
    "questionTypes": [
      "yes-no-not-given",
      "summary-completion",
      "multiple-choice",
      "matching-information"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "matching-information": [
        "option_mapping"
      ]
    }
  },
  "p2-high-16": {
    "examId": "p2-high-16",
    "dataKey": "p2-high-16",
    "script": "./p2-high-16.js",
    "title": "The Importance of Law",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P2/p2-high-16/",
    "filename": "p2-high-16.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-16.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-015.the-importance-of-law",
    "questionTypes": [
      "heading-matching",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-17": {
    "examId": "p2-high-17",
    "dataKey": "p2-high-17",
    "script": "./p2-high-17.js",
    "title": "Herbal Medicines",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-17/",
    "filename": "p2-high-17.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-17.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-039.herbal-medicines",
    "questionTypes": [
      "matching-information",
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p3-medium-18": {
    "examId": "p3-medium-18",
    "dataKey": "p3-medium-18",
    "script": "./p3-medium-18.js",
    "title": "Unlocking the mystery of dreams",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-medium-18/",
    "filename": "p3-medium-18.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-18.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "multiple-choice",
      "matching-features"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-high-19": {
    "examId": "p2-high-19",
    "dataKey": "p2-high-19",
    "script": "./p2-high-19.js",
    "title": "Mind Music",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P2/p2-high-19/",
    "filename": "p2-high-19.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-19.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-021.mind-music",
    "questionTypes": [
      "matching-information",
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p1-medium-20": {
    "examId": "p1-medium-20",
    "dataKey": "p1-medium-20",
    "script": "./p1-medium-20.js",
    "title": "The Development of Plastics",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-medium-20/",
    "filename": "p1-medium-20.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-medium-20.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.plastics",
    "questionTypes": [
      "table-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-high-21": {
    "examId": "p2-high-21",
    "dataKey": "p2-high-21",
    "script": "./p2-high-21.js",
    "title": "Stress Less",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3,
    "path": "reading/P2/p2-high-21/",
    "filename": "p2-high-21.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-21.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p2-061.stress-less",
    "questionTypes": [
      "matching-features",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-features": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-medium-22": {
    "examId": "p3-medium-22",
    "dataKey": "p3-medium-22",
    "script": "./p3-medium-22.js",
    "title": "Neanderthal Technology",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-medium-22/",
    "filename": "p3-medium-22.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-22.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-034.neanderthal-technology",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p2-high-23": {
    "examId": "p2-high-23",
    "dataKey": "p2-high-23",
    "script": "./p2-high-23.js",
    "title": "The Constant Evolution of the Humble Tomato",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-23/",
    "filename": "p2-high-23.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-23.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p2-030.the-constant-evolution-of-the-humble-tomato",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-24": {
    "examId": "p1-high-24",
    "dataKey": "p1-high-24",
    "script": "./p1-high-24.js",
    "title": "Rubber",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P1/p1-high-24/",
    "filename": "p1-high-24.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-24.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b011.new-006.rubber",
    "questionTypes": [
      "true-false-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-25": {
    "examId": "p2-high-25",
    "dataKey": "p2-high-25",
    "script": "./p2-high-25.js",
    "title": "Will Eating Less Make You Live Longer",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-25/",
    "filename": "p2-high-25.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-25.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-004.eating-less",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-27": {
    "examId": "p1-high-27",
    "dataKey": "p1-high-27",
    "script": "./p1-high-27.js",
    "title": "Footprints in the Mud",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-27/",
    "filename": "p1-high-27.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-27.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p1-033.footprints-in-the-mud",
    "questionTypes": [
      "true-false-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-28": {
    "examId": "p3-low-28",
    "dataKey": "p3-low-28",
    "script": "./p3-low-28.js",
    "title": "Images and Places",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-28/",
    "filename": "p3-low-28.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-28.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-051.images-and-places",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p1-medium-29": {
    "examId": "p1-medium-29",
    "dataKey": "p1-medium-29",
    "script": "./p1-medium-29.js",
    "title": "The extinction of the cave bear",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-medium-29/",
    "filename": "p1-medium-29.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-medium-29.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p1-037.extinction-cave-bear",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-30": {
    "examId": "p1-low-30",
    "dataKey": "p1-low-30",
    "script": "./p1-low-30.js",
    "title": "Investing in the Future",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-30/",
    "filename": "p1-low-30.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-30.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-034.investing-in-the-future",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-31": {
    "examId": "p1-high-31",
    "dataKey": "p1-high-31",
    "script": "./p1-high-31.js",
    "title": "Dolls through the ages",
    "category": "P1",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": 2,
    "path": "reading/P1/p1-high-31/",
    "filename": "p1-high-31.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-31.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "short-answer",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "short-answer": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-high-32": {
    "examId": "p3-high-32",
    "dataKey": "p3-high-32",
    "script": "./p3-high-32.js",
    "title": "Science and Filmmaking (CGI)",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-32/",
    "filename": "p3-high-32.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-32.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p1-medium-33": {
    "examId": "p1-medium-33",
    "dataKey": "p1-medium-33",
    "script": "./p1-medium-33.js",
    "title": "The Pyramid of Cestius",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-medium-33/",
    "filename": "p1-medium-33.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-medium-33.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p1-028.the-pyramid-of-cestius",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-34": {
    "examId": "p1-low-34",
    "dataKey": "p1-low-34",
    "script": "./p1-low-34.js",
    "title": "The Slow Food Organization",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-34/",
    "filename": "p1-low-34.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-34.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-040.slow-food-organization",
    "questionTypes": [
      "true-false-not-given",
      "table-completion",
      "short-answer"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "table-completion": [
        "text_entry"
      ],
      "short-answer": [
        "text_entry"
      ]
    }
  },
  "p1-low-35": {
    "examId": "p1-low-35",
    "dataKey": "p1-low-35",
    "script": "./p1-low-35.js",
    "title": "Sweet Trouble",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P1/p1-low-35/",
    "filename": "p1-low-35.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-35.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "matching-features",
      "multiple-choice",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "matching-features": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-low-36": {
    "examId": "p3-low-36",
    "dataKey": "p3-low-36",
    "script": "./p3-low-36.js",
    "title": "Tasmania’s Museum of Old and New Art MONA",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-low-36/",
    "filename": "p3-low-36.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-36.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-007.mona",
    "questionTypes": [
      "yes-no-not-given",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p2-low-37": {
    "examId": "p2-low-37",
    "dataKey": "p2-low-37",
    "script": "./p2-low-37.js",
    "title": "Keeping the water away",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 4,
    "path": "reading/P2/p2-low-37/",
    "filename": "p2-low-37.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-37.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p2-012.keeping-the-water-away",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-38": {
    "examId": "p3-low-38",
    "dataKey": "p3-low-38",
    "script": "./p3-low-38.js",
    "title": "Research into the effects of different teaching styles",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-38/",
    "filename": "p3-low-38.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-38.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-027.research-teaching-styles",
    "questionTypes": [
      "summary-completion",
      "matching-features",
      "matching-information"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "matching-information": [
        "option_mapping"
      ]
    }
  },
  "p2-low-39": {
    "examId": "p2-low-39",
    "dataKey": "p2-low-39",
    "script": "./p2-low-39.js",
    "title": "How to be Happy",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-39/",
    "filename": "p2-low-39.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-39.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-042.how-to-be-happy",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-40": {
    "examId": "p1-low-40",
    "dataKey": "p1-low-40",
    "script": "./p1-low-40.js",
    "title": "Dyes and fabric dyeing",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-40/",
    "filename": "p1-low-40.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-40.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-054.dyes-fabric-dyeing",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-41": {
    "examId": "p2-low-41",
    "dataKey": "p2-low-41",
    "script": "./p2-low-41.js",
    "title": "The Myth of the Eight-hour Sleep",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-41/",
    "filename": "p2-low-41.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-41.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-043.myth-eight-hour-sleep",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-42": {
    "examId": "p3-low-42",
    "dataKey": "p3-low-42",
    "script": "./p3-low-42.js",
    "title": "The peopling of Patagonia",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-low-42/",
    "filename": "p3-low-42.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-42.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-047.peopling-patagonia",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p3-low-43": {
    "examId": "p3-low-43",
    "dataKey": "p3-low-43",
    "script": "./p3-low-43.js",
    "title": "What is social history",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 5,
    "path": "reading/P3/p3-low-43/",
    "filename": "p3-low-43.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-43.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-039.social-history",
    "questionTypes": [
      "summary-completion",
      "yes-no-not-given",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-low-44": {
    "examId": "p3-low-44",
    "dataKey": "p3-low-44",
    "script": "./p3-low-44.js",
    "title": "Conformity",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-44/",
    "filename": "p3-low-44.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-44.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "yes-no-not-given",
      "summary-completion",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-45": {
    "examId": "p1-low-45",
    "dataKey": "p1-low-45",
    "script": "./p1-low-45.js",
    "title": "Sleep Study on Modern-Day Hunter-Gatherers Dispels Popular Notions",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-45/",
    "filename": "p1-low-45.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-45.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p1-011.sleep-study",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-46": {
    "examId": "p1-low-46",
    "dataKey": "p1-low-46",
    "script": "./p1-low-46.js",
    "title": "Sydney Opera House",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-46/",
    "filename": "p1-low-46.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-46.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-017.sydney-opera-house",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-47": {
    "examId": "p1-low-47",
    "dataKey": "p1-low-47",
    "script": "./p1-low-47.js",
    "title": "The Burgess Shale fossils",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-47/",
    "filename": "p1-low-47.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-47.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-013.burgess-shale",
    "questionTypes": [
      "true-false-not-given",
      "note-completion",
      "table-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ],
      "table-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-48": {
    "examId": "p1-low-48",
    "dataKey": "p1-low-48",
    "script": "./p1-low-48.js",
    "title": "The history of the guitar",
    "category": "P1",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": null,
    "path": "reading/P1/p1-low-48/",
    "filename": "p1-low-48.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-48.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "true-false-not-given",
      "table-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "table-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-49": {
    "examId": "p2-low-49",
    "dataKey": "p2-low-49",
    "script": "./p2-low-49.js",
    "title": "Born to Trade",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-49/",
    "filename": "p2-low-49.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-49.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p2-062.born-to-trade",
    "questionTypes": [
      "heading-matching",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p2-low-50": {
    "examId": "p2-low-50",
    "dataKey": "p2-low-50",
    "script": "./p2-low-50.js",
    "title": "Jellyfish – The Dominant Species",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-50/",
    "filename": "p2-low-50.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-50.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p2-022.jellyfish-dominant-species",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-51": {
    "examId": "p2-low-51",
    "dataKey": "p2-low-51",
    "script": "./p2-low-51.js",
    "title": "The gender gap in New Zealand’s high school examination results",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-51/",
    "filename": "p2-low-51.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-51.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "summary-completion",
      "table-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "text_entry"
      ],
      "table-completion": [
        "single_choice"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p1-low-52": {
    "examId": "p1-low-52",
    "dataKey": "p1-low-52",
    "script": "./p1-low-52.js",
    "title": "Caral an ancient South American city",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-52/",
    "filename": "p1-low-52.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-52.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-047.caral",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-53": {
    "examId": "p1-low-53",
    "dataKey": "p1-low-53",
    "script": "./p1-low-53.js",
    "title": "The Early History of Olive Oil",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-53/",
    "filename": "p1-low-53.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-53.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.olive-oil",
    "questionTypes": [
      "true-false-not-given",
      "flow-chart",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "flow-chart": [
        "text_entry"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-54": {
    "examId": "p3-low-54",
    "dataKey": "p3-low-54",
    "script": "./p3-low-54.js",
    "title": "Movement Underwater",
    "category": "P3",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-54/",
    "filename": "p3-low-54.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-54.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "diagram-labelling"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice",
        "text_entry"
      ],
      "diagram-labelling": [
        "text_entry"
      ]
    }
  },
  "p3-low-55": {
    "examId": "p3-low-55",
    "dataKey": "p3-low-55",
    "script": "./p3-low-55.js",
    "title": "Improving Patient Safety",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-55/",
    "filename": "p3-low-55.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-55.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-032.patient-safety",
    "questionTypes": [
      "matching-features",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-low-56": {
    "examId": "p3-low-56",
    "dataKey": "p3-low-56",
    "script": "./p3-low-56.js",
    "title": "Learning to be bilingual",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-56/",
    "filename": "p3-low-56.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-56.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "multiple-choice",
      "summary-completion",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-medium-57": {
    "examId": "p1-medium-57",
    "dataKey": "p1-medium-57",
    "script": "./p1-medium-57.js",
    "title": "The Blockbuster Phenomenon",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P1/p1-medium-57/",
    "filename": "p1-medium-57.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-medium-57.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p1-031.blockbuster-phenomenon",
    "questionTypes": [
      "matching-information",
      "sentence-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "choice_set"
      ]
    }
  },
  "p2-medium-58": {
    "examId": "p2-medium-58",
    "dataKey": "p2-medium-58",
    "script": "./p2-medium-58.js",
    "title": "Insect Decision-Making",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-58/",
    "filename": "p2-medium-58.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-58.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-053.insect-decision-making",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-59": {
    "examId": "p3-low-59",
    "dataKey": "p3-low-59",
    "script": "./p3-low-59.js",
    "title": "Inside the mind of a fan",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-59/",
    "filename": "p3-low-59.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-59.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p3-048.inside-the-mind-of-a-fan",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-medium-60": {
    "examId": "p1-medium-60",
    "dataKey": "p1-medium-60",
    "script": "./p1-medium-60.js",
    "title": "Sorry—who are you",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 3,
    "path": "reading/P1/p1-medium-60/",
    "filename": "p1-medium-60.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-medium-60.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p1-024.sorry-who-are-you",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-61": {
    "examId": "p1-low-61",
    "dataKey": "p1-low-61",
    "script": "./p1-low-61.js",
    "title": "Carnivorous plants",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-61/",
    "filename": "p1-low-61.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-61.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-041.carnivorous-plants",
    "questionTypes": [
      "note-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-low-62": {
    "examId": "p2-low-62",
    "dataKey": "p2-low-62",
    "script": "./p2-low-62.js",
    "title": "The purpose of facial expressions",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-62/",
    "filename": "p2-low-62.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-62.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-medium-63": {
    "examId": "p1-medium-63",
    "dataKey": "p1-medium-63",
    "script": "./p1-medium-63.js",
    "title": "A Brief History of Humans and Food",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-medium-63/",
    "filename": "p1-medium-63.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-medium-63.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-021.humans-food",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-64": {
    "examId": "p2-low-64",
    "dataKey": "p2-low-64",
    "script": "./p2-low-64.js",
    "title": "New filter promises clean water for millions",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P2/p2-low-64/",
    "filename": "p2-low-64.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-64.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.filter",
    "questionTypes": [
      "flow-chart",
      "true-false-not-given",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "flow-chart": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p2-low-65": {
    "examId": "p2-low-65",
    "dataKey": "p2-low-65",
    "script": "./p2-low-65.js",
    "title": "Boring Buildings",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-65/",
    "filename": "p2-low-65.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-65.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-medium-66": {
    "examId": "p3-medium-66",
    "dataKey": "p3-medium-66",
    "script": "./p3-medium-66.js",
    "title": "Mercator - The Map Maker",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-medium-66/",
    "filename": "p3-medium-66.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-66.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.mercator-the-map-maker",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-67": {
    "examId": "p1-low-67",
    "dataKey": "p1-low-67",
    "script": "./p1-low-67.js",
    "title": "Scented Plants",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 3,
    "path": "reading/P1/p1-low-67/",
    "filename": "p1-low-67.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-67.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p1-063.scented-plants",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-low-68": {
    "examId": "p1-low-68",
    "dataKey": "p1-low-68",
    "script": "./p1-low-68.js",
    "title": "The Clipper Races",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-68/",
    "filename": "p1-low-68.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-68.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p1-045.clipper-races",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-69": {
    "examId": "p1-low-69",
    "dataKey": "p1-low-69",
    "script": "./p1-low-69.js",
    "title": "An important language development",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2,
    "path": "reading/P1/p1-low-69/",
    "filename": "p1-low-69.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-69.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-043.important-language-development",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-70": {
    "examId": "p1-low-70",
    "dataKey": "p1-low-70",
    "script": "./p1-low-70.js",
    "title": "Fluorescence Deep sea discovery",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 3,
    "path": "reading/P1/p1-low-70/",
    "filename": "p1-low-70.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-70.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p1-058.deep-sea-discovery",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-71": {
    "examId": "p3-low-71",
    "dataKey": "p3-low-71",
    "script": "./p3-low-71.js",
    "title": "Sea Change for Salinity",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-low-71/",
    "filename": "p3-low-71.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-71.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-054.sea-change-salinity",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p1-low-72": {
    "examId": "p1-low-72",
    "dataKey": "p1-low-72",
    "script": "./p1-low-72.js",
    "title": "How to find your way out of a food desert",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-72/",
    "filename": "p1-low-72.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-72.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-042.food-desert",
    "questionTypes": [
      "note-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-low-73": {
    "examId": "p2-low-73",
    "dataKey": "p2-low-73",
    "script": "./p2-low-73.js",
    "title": "The Power of Smell",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3,
    "path": "reading/P2/p2-low-73/",
    "filename": "p2-low-73.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-73.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-036.power-of-smell",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-74": {
    "examId": "p3-low-74",
    "dataKey": "p3-low-74",
    "script": "./p3-low-74.js",
    "title": "The Placebo Effect5",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-74/",
    "filename": "p3-low-74.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-74.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "short-answer",
      "multiple-choice",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "short-answer": [
        "text_entry"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-low-75": {
    "examId": "p2-low-75",
    "dataKey": "p2-low-75",
    "script": "./p2-low-75.js",
    "title": "Lean Production Innovation",
    "category": "P2",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-75/",
    "filename": "p2-low-75.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-75.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "heading-matching",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-76": {
    "examId": "p3-low-76",
    "dataKey": "p3-low-76",
    "script": "./p3-low-76.js",
    "title": "Sign, Baby, Sign!",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P3/p3-low-76/",
    "filename": "p3-low-76.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-76.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "questionTypes": [
      "matching-information",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    },
    "zyzPassageId": "passage.owner.20261004.intake2.f13"
  },
  "p2-low-77": {
    "examId": "p2-low-77",
    "dataKey": "p2-low-77",
    "script": "./p2-low-77.js",
    "title": "Mammoth Kill",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-77/",
    "filename": "p2-low-77.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-77.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p2-023.mammoth-kill",
    "questionTypes": [
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p3-low-78": {
    "examId": "p3-low-78",
    "dataKey": "p3-low-78",
    "script": "./p3-low-78.js",
    "title": "The Costs of Brand Loyalty",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-low-78/",
    "filename": "p3-low-78.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-78.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p3-049.the-costs-of-brand-loyalty",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p1-high-79": {
    "examId": "p1-high-79",
    "dataKey": "p1-high-79",
    "script": "./p1-high-79.js",
    "title": "The Development of The Silk Industry",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2,
    "path": "reading/P1/p1-high-79/",
    "filename": "p1-high-79.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-79.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-038.silk-industry",
    "questionTypes": [
      "note-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-low-80": {
    "examId": "p1-low-80",
    "dataKey": "p1-low-80",
    "script": "./p1-low-80.js",
    "title": "The unsung sense",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 3,
    "path": "reading/P1/p1-low-80/",
    "filename": "p1-low-80.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-80.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-048.unsung-sense",
    "questionTypes": [
      "note-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-low-81": {
    "examId": "p1-low-81",
    "dataKey": "p1-low-81",
    "script": "./p1-low-81.js",
    "title": "Salt",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P1/p1-low-81/",
    "filename": "p1-low-81.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-81.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "true-false-not-given",
      "sentence-completion",
      "diagram-labelling"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "sentence-completion": [
        "text_entry"
      ],
      "diagram-labelling": [
        "text_entry"
      ]
    }
  },
  "p1-high-82": {
    "examId": "p1-high-82",
    "dataKey": "p1-high-82",
    "script": "./p1-high-82.js",
    "title": "Think Small",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-82/",
    "filename": "p1-high-82.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-82.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p1-055.think-small",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-83": {
    "examId": "p3-low-83",
    "dataKey": "p3-low-83",
    "script": "./p3-low-83.js",
    "title": "1018 Looking for inspiration",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-83/",
    "filename": "p3-low-83.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-83.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "matching-features",
      "summary-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-low-84": {
    "examId": "p1-low-84",
    "dataKey": "p1-low-84",
    "script": "./p1-low-84.js",
    "title": "Why good ideas fail TF",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-84/",
    "filename": "p1-low-84.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-84.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-049.why-good-ideas-fail",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-85": {
    "examId": "p3-low-85",
    "dataKey": "p3-low-85",
    "script": "./p3-low-85.js",
    "title": "Music soothes and awes",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-85/",
    "filename": "p3-low-85.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-85.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "yes-no-not-given",
      "multiple-choice",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    }
  },
  "p2-medium-86": {
    "examId": "p2-medium-86",
    "dataKey": "p2-medium-86",
    "script": "./p2-medium-86.js",
    "title": "Urban Regeneration",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-86/",
    "filename": "p2-medium-86.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-86.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-037.urban-regeneration",
    "questionTypes": [
      "heading-matching",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-87": {
    "examId": "p2-low-87",
    "dataKey": "p2-low-87",
    "script": "./p2-low-87.js",
    "title": "1025 Speaking of Nothing [Pretest]",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-87/",
    "filename": "p2-low-87.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-87.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-88": {
    "examId": "p3-low-88",
    "dataKey": "p3-low-88",
    "script": "./p3-low-88.js",
    "title": "1025 Translating a key to international understanding",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-88/",
    "filename": "p3-low-88.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-88.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "summary-completion",
      "matching-features",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ]
    }
  },
  "p3-high-89": {
    "examId": "p3-high-89",
    "dataKey": "p3-high-89",
    "script": "./p3-high-89.js",
    "title": "Looking at daily life in ancient Rome",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 5,
    "path": "reading/P3/p3-high-89/",
    "filename": "p3-high-89.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-89.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-050.ancient-rome",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p1-high-90": {
    "examId": "p1-high-90",
    "dataKey": "p1-high-90",
    "script": "./p1-high-90.js",
    "title": "The History of Tea",
    "category": "P1",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-90/",
    "filename": "p1-high-90.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-90.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "short-answer",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "short-answer": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-high-91": {
    "examId": "p2-high-91",
    "dataKey": "p2-high-91",
    "script": "./p2-high-91.js",
    "title": "Australia’s camouflaged creatures",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-91/",
    "filename": "p2-high-91.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-91.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-028.camouflaged-creatures",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-92": {
    "examId": "p1-high-92",
    "dataKey": "p1-high-92",
    "script": "./p1-high-92.js",
    "title": "Dust and the American West",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 3,
    "path": "reading/P1/p1-high-92/",
    "filename": "p1-high-92.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-92.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-027.dust-american-west",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p2-medium-93": {
    "examId": "p2-medium-93",
    "dataKey": "p2-medium-93",
    "script": "./p2-medium-93.js",
    "title": "Antarctic research",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-93/",
    "filename": "p2-medium-93.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-93.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-047.antarctic-research",
    "questionTypes": [
      "matching-information",
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-low-94": {
    "examId": "p2-low-94",
    "dataKey": "p2-low-94",
    "script": "./p2-low-94.js",
    "title": "The importance of being playful",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-94/",
    "filename": "p2-low-94.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-94.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-048.importance-being-playful",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-95": {
    "examId": "p3-low-95",
    "dataKey": "p3-low-95",
    "script": "./p3-low-95.js",
    "title": "The strange world of sight",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 5,
    "path": "reading/P3/p3-low-95/",
    "filename": "p3-low-95.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-95.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-006.strange-world-sight",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p2-low-96": {
    "examId": "p2-low-96",
    "dataKey": "p2-low-96",
    "script": "./p2-low-96.js",
    "title": "[Pretest] Why Do We Need Sleep",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-96/",
    "filename": "p2-low-96.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-96.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "short-answer",
      "multiple-choice",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "short-answer": [
        "text_entry"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-97": {
    "examId": "p3-low-97",
    "dataKey": "p3-low-97",
    "script": "./p3-low-97.js",
    "title": "Saving languages",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-97/",
    "filename": "p3-low-97.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-97.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-low-98": {
    "examId": "p3-low-98",
    "dataKey": "p3-low-98",
    "script": "./p3-low-98.js",
    "title": "Petrol power an eco-revolution",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-98/",
    "filename": "p3-low-98.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-98.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-023.petrol-power",
    "questionTypes": [
      "multiple-choice",
      "summary-completion",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-low-99": {
    "examId": "p1-low-99",
    "dataKey": "p1-low-99",
    "script": "./p1-low-99.js",
    "title": "The history of the bar code",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 3,
    "path": "reading/P1/p1-low-99/",
    "filename": "p1-low-99.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-99.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-035.history-bar-code",
    "questionTypes": [
      "note-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-low-100": {
    "examId": "p3-low-100",
    "dataKey": "p3-low-100",
    "script": "./p3-low-100.js",
    "title": "Mirror",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-100/",
    "filename": "p3-low-100.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-100.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "yes-no-not-given",
      "multiple-choice",
      "short-answer"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "short-answer": [
        "option_mapping"
      ]
    }
  },
  "p1-high-101": {
    "examId": "p1-high-101",
    "dataKey": "p1-high-101",
    "script": "./p1-high-101.js",
    "title": "The Impact of the Potato",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 1,
    "path": "reading/P1/p1-high-101/",
    "filename": "p1-high-101.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-101.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "true-false-not-given",
      "short-answer"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "short-answer": [
        "text_entry"
      ]
    }
  },
  "p2-low-102": {
    "examId": "p2-low-102",
    "dataKey": "p2-low-102",
    "script": "./p2-low-102.js",
    "title": "The power of music",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-102/",
    "filename": "p2-low-102.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-102.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-low-103": {
    "examId": "p2-low-103",
    "dataKey": "p2-low-103",
    "script": "./p2-low-103.js",
    "title": "The economic effect of climate",
    "category": "P2",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-103/",
    "filename": "p2-low-103.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-103.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "heading-matching",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-104": {
    "examId": "p2-low-104",
    "dataKey": "p2-low-104",
    "script": "./p2-low-104.js",
    "title": "1115 Should we stop eating meat",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-104/",
    "filename": "p2-low-104.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-104.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-024.stop-eating-meat",
    "questionTypes": [
      "matching-information",
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p1-high-105": {
    "examId": "p1-high-105",
    "dataKey": "p1-high-105",
    "script": "./p1-high-105.js",
    "title": "A survivor’s story",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P1/p1-high-105/",
    "filename": "p1-high-105.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-105.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-003.survivor-story",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-106": {
    "examId": "p1-low-106",
    "dataKey": "p1-low-106",
    "script": "./p1-low-106.js",
    "title": "The Importance of Business Cards",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-106/",
    "filename": "p1-low-106.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-106.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-036.business-cards",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-107": {
    "examId": "p1-low-107",
    "dataKey": "p1-low-107",
    "script": "./p1-low-107.js",
    "title": "The life of Beatrix Potter",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-107/",
    "filename": "p1-low-107.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-107.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b010.p1-079.the-life-of-beatrix-potter",
    "questionTypes": [
      "note-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-low-108": {
    "examId": "p1-low-108",
    "dataKey": "p1-low-108",
    "script": "./p1-low-108.js",
    "title": "The nature of Yawning",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P1/p1-low-108/",
    "filename": "p1-low-108.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-108.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-109": {
    "examId": "p1-low-109",
    "dataKey": "p1-low-109",
    "script": "./p1-low-109.js",
    "title": "The Origin of Paper",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-109/",
    "filename": "p1-low-109.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-109.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b011.new-010.the-origin-of-paper",
    "questionTypes": [
      "true-false-not-given",
      "table-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "table-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-110": {
    "examId": "p1-high-110",
    "dataKey": "p1-high-110",
    "script": "./p1-high-110.js",
    "title": "The Pearls",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P1/p1-high-110/",
    "filename": "p1-high-110.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-110.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "summary-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-low-111": {
    "examId": "p1-low-111",
    "dataKey": "p1-low-111",
    "script": "./p1-low-111.js",
    "title": "The Rise and Fall of Detective Stories",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 3,
    "path": "reading/P1/p1-low-111/",
    "filename": "p1-low-111.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-111.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p1-064.rise-fall-detective-stories",
    "questionTypes": [
      "true-false-not-given",
      "table-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "table-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-112": {
    "examId": "p1-low-112",
    "dataKey": "p1-low-112",
    "script": "./p1-low-112.js",
    "title": "The Tuatara of New Zealand",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2,
    "path": "reading/P1/p1-low-112/",
    "filename": "p1-low-112.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-112.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p1-065.tuatara-new-zealand",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-113": {
    "examId": "p1-low-113",
    "dataKey": "p1-low-113",
    "script": "./p1-low-113.js",
    "title": "Thomas Young The last man who knew everything",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-113/",
    "filename": "p1-low-113.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-113.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p1-061.the-last-man-who-knew-everything",
    "questionTypes": [
      "true-false-not-given",
      "short-answer"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "short-answer": [
        "text_entry"
      ]
    }
  },
  "p1-low-114": {
    "examId": "p1-low-114",
    "dataKey": "p1-low-114",
    "script": "./p1-low-114.js",
    "title": "Triumph of the City",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-low-114/",
    "filename": "p1-low-114.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-114.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p1-052.triumph-of-the-city",
    "questionTypes": [
      "note-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-medium-115": {
    "examId": "p1-medium-115",
    "dataKey": "p1-medium-115",
    "script": "./p1-medium-115.js",
    "title": "Tunnelling under the Thames",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2,
    "path": "reading/P1/p1-medium-115/",
    "filename": "p1-medium-115.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-medium-115.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-022.tunnelling-thames",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-116": {
    "examId": "p1-low-116",
    "dataKey": "p1-low-116",
    "script": "./p1-low-116.js",
    "title": "Advertising Needs Attention",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P1/p1-low-116/",
    "filename": "p1-low-116.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-116.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "true-false-not-given",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p1-medium-117": {
    "examId": "p1-medium-117",
    "dataKey": "p1-medium-117",
    "script": "./p1-medium-117.js",
    "title": "What Lucy Taught Us",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P1/p1-medium-117/",
    "filename": "p1-medium-117.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-medium-117.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-018.what-lucy-taught-us",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-118": {
    "examId": "p1-high-118",
    "dataKey": "p1-high-118",
    "script": "./p1-high-118.js",
    "title": "William Gilbert and Magnetism",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P1/p1-high-118/",
    "filename": "p1-high-118.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-118.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "heading-matching",
      "yes-no-not-given",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "choice_set"
      ]
    },
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.owner.20261005.adjudication.n066"
  },
  "p1-medium-119": {
    "examId": "p1-medium-119",
    "dataKey": "p1-medium-119",
    "script": "./p1-medium-119.js",
    "title": "Wood",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2,
    "path": "reading/P1/p1-medium-119/",
    "filename": "p1-medium-119.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-medium-119.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-053.wood",
    "questionTypes": [
      "true-false-not-given",
      "short-answer"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "short-answer": [
        "text_entry"
      ]
    }
  },
  "p2-high-120": {
    "examId": "p2-high-120",
    "dataKey": "p2-high-120",
    "script": "./p2-high-120.js",
    "title": "A new look for Talbot Park",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P2/p2-high-120/",
    "filename": "p2-high-120.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-120.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-014.talbot-park",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-medium-121": {
    "examId": "p2-medium-121",
    "dataKey": "p2-medium-121",
    "script": "./p2-medium-121.js",
    "title": "A unique golden textile",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-121/",
    "filename": "p2-medium-121.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-121.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-002.golden-textile",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-122": {
    "examId": "p2-low-122",
    "dataKey": "p2-low-122",
    "script": "./p2-low-122.js",
    "title": "Biophilic Design",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-122/",
    "filename": "p2-low-122.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-122.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-040.biophilic-design",
    "questionTypes": [
      "matching-information",
      "sentence-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "choice_set"
      ]
    }
  },
  "p2-high-123": {
    "examId": "p2-high-123",
    "dataKey": "p2-high-123",
    "script": "./p2-high-123.js",
    "title": "Bird Migration",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-123/",
    "filename": "p2-high-123.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-123.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-010.bird-migration",
    "questionTypes": [
      "heading-matching",
      "multiple-choice",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-124": {
    "examId": "p2-high-124",
    "dataKey": "p2-high-124",
    "script": "./p2-high-124.js",
    "title": "Corporate Social Responsibility",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-124/",
    "filename": "p2-high-124.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-124.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p2-008.corporate-social-responsibility",
    "questionTypes": [
      "heading-matching",
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-low-125": {
    "examId": "p2-low-125",
    "dataKey": "p2-low-125",
    "script": "./p2-low-125.js",
    "title": "Egypt’s ancient boat-builders",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-125/",
    "filename": "p2-low-125.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-125.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "sentence-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "sentence-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-medium-126": {
    "examId": "p2-medium-126",
    "dataKey": "p2-medium-126",
    "script": "./p2-medium-126.js",
    "title": "How are deserts formed",
    "category": "P2",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": 3,
    "path": "reading/P2/p2-medium-126/",
    "filename": "p2-medium-126.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-126.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-low-127": {
    "examId": "p1-low-127",
    "dataKey": "p1-low-127",
    "script": "./p1-low-127.js",
    "title": "Ambergris",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 3,
    "path": "reading/P1/p1-low-127/",
    "filename": "p1-low-127.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-127.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.matching-variants.features-main.ambergris",
    "questionTypes": [
      "classification",
      "flow-chart",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "classification": [
        "option_mapping"
      ],
      "flow-chart": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-high-128": {
    "examId": "p2-high-128",
    "dataKey": "p2-high-128",
    "script": "./p2-high-128.js",
    "title": "How Well Do We Concentrate_",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-high-128/",
    "filename": "p2-high-128.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-128.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p2-050.how-well-do-people-concentrate",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p2-medium-129": {
    "examId": "p2-medium-129",
    "dataKey": "p2-medium-129",
    "script": "./p2-medium-129.js",
    "title": "Intelligent behaviour in birds",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-129/",
    "filename": "p2-medium-129.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-129.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p2-058.intelligent-behaviour-in-birds",
    "questionTypes": [
      "heading-matching",
      "matching-features"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-high-130": {
    "examId": "p2-high-130",
    "dataKey": "p2-high-130",
    "script": "./p2-high-130.js",
    "title": "Investment in shares versus investment in other assets",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 4,
    "path": "reading/P2/p2-high-130/",
    "filename": "p2-high-130.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-130.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p2-063.investment-shares-versus-other-assets",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-131": {
    "examId": "p2-high-131",
    "dataKey": "p2-high-131",
    "script": "./p2-high-131.js",
    "title": "Learning from the Romans",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-131/",
    "filename": "p2-high-131.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-131.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-007.learning-from-the-romans",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-132": {
    "examId": "p2-low-132",
    "dataKey": "p2-low-132",
    "script": "./p2-low-132.js",
    "title": "Orientation of Birds",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-132/",
    "filename": "p2-low-132.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-132.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "summary-completion",
      "table-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "text_entry"
      ],
      "table-completion": [
        "single_choice"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-high-133": {
    "examId": "p2-high-133",
    "dataKey": "p2-high-133",
    "script": "./p2-high-133.js",
    "title": "Playing soccer",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-133/",
    "filename": "p2-high-133.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-133.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-006.playing-soccer",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-134": {
    "examId": "p2-high-134",
    "dataKey": "p2-high-134",
    "script": "./p2-high-134.js",
    "title": "Roller coaster",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P2/p2-high-134/",
    "filename": "p2-high-134.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-134.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.diagram.roller",
    "questionTypes": [
      "diagram-labelling",
      "summary-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "diagram-labelling": [
        "text_entry"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-low-135": {
    "examId": "p2-low-135",
    "dataKey": "p2-low-135",
    "script": "./p2-low-135.js",
    "title": "Skyscraper Farming",
    "category": "P2",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-135/",
    "filename": "p2-low-135.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-135.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "heading-matching",
      "short-answer",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "short-answer": [
        "text_entry"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p2-high-136": {
    "examId": "p2-high-136",
    "dataKey": "p2-high-136",
    "script": "./p2-high-136.js",
    "title": "Solving the problem of waste disposal",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-136/",
    "filename": "p2-high-136.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-136.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-011.waste-disposal",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-137": {
    "examId": "p2-high-137",
    "dataKey": "p2-high-137",
    "script": "./p2-high-137.js",
    "title": "Surviving city life",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-137/",
    "filename": "p2-high-137.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-137.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-046.surviving-city-life",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-low-138": {
    "examId": "p1-low-138",
    "dataKey": "p1-low-138",
    "script": "./p1-low-138.js",
    "title": "Australian artist Margaret Preston",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P1/p1-low-138/",
    "filename": "p1-low-138.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-138.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "true-false-not-given",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-139": {
    "examId": "p2-high-139",
    "dataKey": "p2-high-139",
    "script": "./p2-high-139.js",
    "title": "The conquest of malaria in Italy",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-139/",
    "filename": "p2-high-139.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-139.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-033.malaria-italy",
    "questionTypes": [
      "summary-completion",
      "true-false-not-given",
      "matching-information"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ],
      "matching-information": [
        "option_mapping"
      ]
    }
  },
  "p2-low-140": {
    "examId": "p2-low-140",
    "dataKey": "p2-low-140",
    "script": "./p2-low-140.js",
    "title": "The dingo debate",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-140/",
    "filename": "p2-low-140.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-140.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p2-064.the-dingo-debate",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-141": {
    "examId": "p2-high-141",
    "dataKey": "p2-high-141",
    "script": "./p2-high-141.js",
    "title": "The fascinating world of attine ants",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 4,
    "path": "reading/P2/p2-high-141/",
    "filename": "p2-high-141.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-141.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-009.attine-ants",
    "questionTypes": [
      "matching-information",
      "classification",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "classification": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p2-low-142": {
    "examId": "p2-low-142",
    "dataKey": "p2-low-142",
    "script": "./p2-low-142.js",
    "title": "The fashion industry",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3,
    "path": "reading/P2/p2-low-142/",
    "filename": "p2-low-142.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-142.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-018.fashion-industry",
    "questionTypes": [
      "heading-matching",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "choice_set"
      ]
    }
  },
  "p2-low-143": {
    "examId": "p2-low-143",
    "dataKey": "p2-low-143",
    "script": "./p2-low-143.js",
    "title": "The impact of invasive species",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-143/",
    "filename": "p2-low-143.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-143.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-051.invasive-species",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p2-medium-144": {
    "examId": "p2-medium-144",
    "dataKey": "p2-medium-144",
    "script": "./p2-medium-144.js",
    "title": "The plan to bring an asteroid to Earth",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-144/",
    "filename": "p2-medium-144.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-144.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-034.asteroid-earth",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-145": {
    "examId": "p2-high-145",
    "dataKey": "p2-high-145",
    "script": "./p2-high-145.js",
    "title": "The return of monkey life",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 4,
    "path": "reading/P2/p2-high-145/",
    "filename": "p2-high-145.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-145.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-035.return-monkey-life",
    "questionTypes": [
      "matching-information",
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-medium-146": {
    "examId": "p2-medium-146",
    "dataKey": "p2-medium-146",
    "script": "./p2-medium-146.js",
    "title": "The Tasmanian Tiger",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-146/",
    "filename": "p2-medium-146.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-146.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-003.tasmanian-tiger",
    "questionTypes": [
      "summary-completion",
      "matching-features",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p2-low-147": {
    "examId": "p2-low-147",
    "dataKey": "p2-low-147",
    "script": "./p2-low-147.js",
    "title": "Who wrote Shakespeare's plays",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-147/",
    "filename": "p2-low-147.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-147.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-041.who-wrote-shakespeare",
    "questionTypes": [
      "matching-information",
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-low-148": {
    "examId": "p2-low-148",
    "dataKey": "p2-low-148",
    "script": "./p2-low-148.js",
    "title": "Why do we need the arts_",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-148/",
    "filename": "p2-low-148.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-148.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "choice_set"
      ]
    }
  },
  "p1-low-149": {
    "examId": "p1-low-149",
    "dataKey": "p1-low-149",
    "script": "./p1-low-149.js",
    "title": "Categorizing societies",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P1/p1-low-149/",
    "filename": "p1-low-149.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-149.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "true-false-not-given",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-high-150": {
    "examId": "p3-high-150",
    "dataKey": "p3-high-150",
    "script": "./p3-high-150.js",
    "title": "A closer examination of a study on verbal and non-verbal messages",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-150/",
    "filename": "p3-high-150.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-150.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-005.verbal-messages",
    "questionTypes": [
      "summary-completion",
      "yes-no-not-given",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-low-151": {
    "examId": "p3-low-151",
    "dataKey": "p3-low-151",
    "script": "./p3-low-151.js",
    "title": "Book Review The Discovery of Slowness",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-low-151/",
    "filename": "p3-low-151.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-151.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p3-064.book-review-the-discovery-of-slowness",
    "questionTypes": [
      "matching-information",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-medium-152": {
    "examId": "p3-medium-152",
    "dataKey": "p3-medium-152",
    "script": "./p3-medium-152.js",
    "title": "Charles Darwin and Evolutionary Psychology",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4,
    "path": "reading/P3/p3-medium-152/",
    "filename": "p3-medium-152.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-152.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-018.charles-darwin-evolutionary-psychology",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p3-low-153": {
    "examId": "p3-low-153",
    "dataKey": "p3-low-153",
    "script": "./p3-low-153.js",
    "title": "Crossing the Threshold",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-153/",
    "filename": "p3-low-153.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-153.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-medium-154": {
    "examId": "p3-medium-154",
    "dataKey": "p3-medium-154",
    "script": "./p3-medium-154.js",
    "title": "Decisions, Decisions",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-medium-154/",
    "filename": "p3-medium-154.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-154.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "multiple-choice",
      "summary-completion",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-medium-155": {
    "examId": "p3-medium-155",
    "dataKey": "p3-medium-155",
    "script": "./p3-medium-155.js",
    "title": "Does class size matter_",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-medium-155/",
    "filename": "p3-medium-155.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-155.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-024.class-size",
    "questionTypes": [
      "matching-information",
      "classification"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "classification": [
        "option_mapping"
      ]
    }
  },
  "p3-high-156": {
    "examId": "p3-high-156",
    "dataKey": "p3-high-156",
    "script": "./p3-high-156.js",
    "title": "Elephant Communication",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-high-156/",
    "filename": "p3-high-156.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-156.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "diagram-labelling",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "diagram-labelling": [
        "text_entry"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-high-157": {
    "examId": "p3-high-157",
    "dataKey": "p3-high-157",
    "script": "./p3-high-157.js",
    "title": "Flower Power",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P3/p3-high-157/",
    "filename": "p3-high-157.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-157.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-021.flower-power",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-158": {
    "examId": "p3-low-158",
    "dataKey": "p3-low-158",
    "script": "./p3-low-158.js",
    "title": "Game theory",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-158/",
    "filename": "p3-low-158.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-158.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-high-159": {
    "examId": "p3-high-159",
    "dataKey": "p3-high-159",
    "script": "./p3-high-159.js",
    "title": "Grimm’s Fairy Tales",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-high-159/",
    "filename": "p3-high-159.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-159.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "yes-no-not-given",
      "multiple-choice",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    },
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.owner.20261005.adjudication.f34"
  },
  "p1-low-160": {
    "examId": "p1-low-160",
    "dataKey": "p1-low-160",
    "script": "./p1-low-160.js",
    "title": "Chili peppers",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P1/p1-low-160/",
    "filename": "p1-low-160.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-160.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "true-false-not-given",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-high-161": {
    "examId": "p3-high-161",
    "dataKey": "p3-high-161",
    "script": "./p3-high-161.js",
    "title": "Insect-inspired robots",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-161/",
    "filename": "p3-high-161.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-161.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-044.insect-inspired-robots",
    "questionTypes": [
      "matching-information",
      "short-answer",
      "matching-features"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "short-answer": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p3-medium-162": {
    "examId": "p3-medium-162",
    "dataKey": "p3-medium-162",
    "script": "./p3-medium-162.js",
    "title": "Jean Piaget (1896–1980)",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 5,
    "path": "reading/P3/p3-medium-162/",
    "filename": "p3-medium-162.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-162.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-025.jean-piaget",
    "questionTypes": [
      "multiple-choice",
      "summary-completion",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-low-163": {
    "examId": "p3-low-163",
    "dataKey": "p3-low-163",
    "script": "./p3-low-163.js",
    "title": "Keeping the Fun in Funfairs",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-163/",
    "filename": "p3-low-163.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-163.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "heading-matching",
      "short-answer",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "short-answer": [
        "text_entry"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-high-164": {
    "examId": "p3-high-164",
    "dataKey": "p3-high-164",
    "script": "./p3-high-164.js",
    "title": "Language Strategy in Multinational Companies",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-high-164/",
    "filename": "p3-high-164.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-164.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "summary-completion",
      "sentence-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-low-165": {
    "examId": "p3-low-165",
    "dataKey": "p3-low-165",
    "script": "./p3-low-165.js",
    "title": "Let’s teach them how to teach",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-165/",
    "filename": "p3-low-165.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-165.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-166": {
    "examId": "p3-low-166",
    "dataKey": "p3-low-166",
    "script": "./p3-low-166.js",
    "title": "Life on Mars_",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-166/",
    "filename": "p3-low-166.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-166.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    },
    "zyzPassageId": "passage.owner.20261005.adjudication.n097"
  },
  "p3-high-167": {
    "examId": "p3-high-167",
    "dataKey": "p3-high-167",
    "script": "./p3-high-167.js",
    "title": "Living dunes",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-high-167/",
    "filename": "p3-high-167.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-167.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-037.living-dunes",
    "questionTypes": [
      "heading-matching",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-medium-168": {
    "examId": "p3-medium-168",
    "dataKey": "p3-medium-168",
    "script": "./p3-medium-168.js",
    "title": "Marketing and the information age",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4,
    "path": "reading/P3/p3-medium-168/",
    "filename": "p3-medium-168.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-168.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-045.marketing-information-age",
    "questionTypes": [
      "matching-information",
      "yes-no-not-given",
      "flow-chart"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "flow-chart": [
        "text_entry"
      ]
    }
  },
  "p3-medium-169": {
    "examId": "p3-medium-169",
    "dataKey": "p3-medium-169",
    "script": "./p3-medium-169.js",
    "title": "Music Language We All Speak",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-medium-169/",
    "filename": "p3-medium-169.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-169.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-11",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-high-170": {
    "examId": "p3-high-170",
    "dataKey": "p3-high-170",
    "script": "./p3-high-170.js",
    "title": "Pacific Navigation and Voyaging",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-170/",
    "filename": "p3-high-170.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-170.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p3-065.pacific-navigation-and-voyaging",
    "questionTypes": [
      "yes-no-not-given",
      "multiple-choice",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    }
  },
  "p1-high-171": {
    "examId": "p1-high-171",
    "dataKey": "p1-high-171",
    "script": "./p1-high-171.js",
    "title": "Fishbourne Roman Palace",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-171/",
    "filename": "p1-high-171.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-171.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-010.fishbourne-roman-palace",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-172": {
    "examId": "p3-low-172",
    "dataKey": "p3-low-172",
    "script": "./p3-low-172.js",
    "title": "Rebranding art museums",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 5,
    "path": "reading/P3/p3-low-172/",
    "filename": "p3-low-172.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-172.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-010.rebranding-art-museums",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    }
  },
  "p3-high-173": {
    "examId": "p3-high-173",
    "dataKey": "p3-high-173",
    "script": "./p3-high-173.js",
    "title": "Robert Louis Stevenson",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 5,
    "path": "reading/P3/p3-high-173/",
    "filename": "p3-high-173.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-173.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-008.robert-louis-stevenson",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p3-high-174": {
    "examId": "p3-high-174",
    "dataKey": "p3-high-174",
    "script": "./p3-high-174.js",
    "title": "Some views on the use of headphones",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-high-174/",
    "filename": "p3-high-174.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-174.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-012.headphones",
    "questionTypes": [
      "yes-no-not-given",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p3-low-175": {
    "examId": "p3-low-175",
    "dataKey": "p3-low-175",
    "script": "./p3-low-175.js",
    "title": "Termite Mounds",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-175/",
    "filename": "p3-low-175.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-175.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-026.termite-mounds",
    "questionTypes": [
      "heading-matching",
      "diagram-labelling",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "diagram-labelling": [
        "text_entry"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-medium-176": {
    "examId": "p3-medium-176",
    "dataKey": "p3-medium-176",
    "script": "./p3-medium-176.js",
    "title": "The Analysis of Fear",
    "category": "P3",
    "frequency": "low",
    "frequencyMonth": "2026-11",
    "difficultyScore": null,
    "path": "reading/P3/p3-medium-176/",
    "filename": "p3-medium-176.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-176.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-medium-177": {
    "examId": "p3-medium-177",
    "dataKey": "p3-medium-177",
    "script": "./p3-medium-177.js",
    "title": "The Art of Deception",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-medium-177/",
    "filename": "p3-medium-177.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-177.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-014.art-of-deception",
    "questionTypes": [
      "multiple-choice",
      "summary-completion",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-high-178": {
    "examId": "p3-high-178",
    "dataKey": "p3-high-178",
    "script": "./p3-high-178.js",
    "title": "The benefits of learning an instrument",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-high-178/",
    "filename": "p3-high-178.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-178.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "yes-no-not-given",
      "multiple-choice",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-medium-179": {
    "examId": "p3-medium-179",
    "dataKey": "p3-medium-179",
    "script": "./p3-medium-179.js",
    "title": "The Exploration of Mars",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-medium-179/",
    "filename": "p3-medium-179.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-179.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "short-answer"
    ],
    "questionTypeDetails": {
      "short-answer": [
        "text_entry"
      ]
    }
  },
  "p3-high-180": {
    "examId": "p3-high-180",
    "dataKey": "p3-high-180",
    "script": "./p3-high-180.js",
    "title": "The fluoridation controversy",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-high-180/",
    "filename": "p3-high-180.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-180.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-high-181": {
    "examId": "p3-high-181",
    "dataKey": "p3-high-181",
    "script": "./p3-high-181.js",
    "title": "The Fruit Book",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 5,
    "path": "reading/P3/p3-high-181/",
    "filename": "p3-high-181.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-181.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "table-completion",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "table-completion": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-medium-182": {
    "examId": "p1-medium-182",
    "dataKey": "p1-medium-182",
    "script": "./p1-medium-182.js",
    "title": "Listening to the Ocean",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P1/p1-medium-182/",
    "filename": "p1-medium-182.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-medium-182.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p1-039.listening-to-the-ocean",
    "questionTypes": [
      "true-false-not-given",
      "matching-information",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-medium-183": {
    "examId": "p3-medium-183",
    "dataKey": "p3-medium-183",
    "script": "./p3-medium-183.js",
    "title": "The hazards of multitasking",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4,
    "path": "reading/P3/p3-medium-183/",
    "filename": "p3-medium-183.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-183.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p3-066.the-hazards-of-multitasking",
    "questionTypes": [
      "matching-features",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-features": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-high-184": {
    "examId": "p3-high-184",
    "dataKey": "p3-high-184",
    "script": "./p3-high-184.js",
    "title": "The New Zealand writer Margaret Mahy",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-high-184/",
    "filename": "p3-high-184.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-184.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.authoring.margaret",
    "questionTypes": [
      "yes-no-not-given",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-medium-185": {
    "examId": "p3-medium-185",
    "dataKey": "p3-medium-185",
    "script": "./p3-medium-185.js",
    "title": "The Pirahã people of Brazil",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-medium-185/",
    "filename": "p3-medium-185.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-185.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b008.p3-067.the-piraha-people-of-brazil",
    "questionTypes": [
      "multiple-choice",
      "summary-completion",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-low-186": {
    "examId": "p3-low-186",
    "dataKey": "p3-low-186",
    "script": "./p3-low-186.js",
    "title": "The Robbers Cave Study",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-186/",
    "filename": "p3-low-186.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-186.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p3-046.the-robbers-cave-study",
    "questionTypes": [
      "multiple-choice",
      "summary-completion",
      "table-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "table-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-187": {
    "examId": "p3-low-187",
    "dataKey": "p3-low-187",
    "script": "./p3-low-187.js",
    "title": "The science of sleep",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-187/",
    "filename": "p3-low-187.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-187.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "matching-features",
      "sentence-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "matching-features": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-medium-188": {
    "examId": "p3-medium-188",
    "dataKey": "p3-medium-188",
    "script": "./p3-medium-188.js",
    "title": "The Significant Role of Mother Tongue in Education",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-medium-188/",
    "filename": "p3-medium-188.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-188.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b011.new-018.the-significant-role-of-mother-tongue-in-education",
    "questionTypes": [
      "multiple-choice",
      "summary-completion",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-high-189": {
    "examId": "p3-high-189",
    "dataKey": "p3-high-189",
    "script": "./p3-high-189.js",
    "title": "The tuatara – past and future",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-189/",
    "filename": "p3-high-189.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-189.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-031.tuatara",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p3-low-190": {
    "examId": "p3-low-190",
    "dataKey": "p3-low-190",
    "script": "./p3-low-190.js",
    "title": "The value of literary prizes",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-190/",
    "filename": "p3-low-190.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-190.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    }
  },
  "p3-medium-191": {
    "examId": "p3-medium-191",
    "dataKey": "p3-medium-191",
    "script": "./p3-medium-191.js",
    "title": "Video Games’ Unexpected Benefits to the Human Brain",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-medium-191/",
    "filename": "p3-medium-191.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-191.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "short-answer"
    ],
    "questionTypeDetails": {
      "short-answer": [
        "text_entry"
      ]
    }
  },
  "p3-high-192": {
    "examId": "p3-high-192",
    "dataKey": "p3-high-192",
    "script": "./p3-high-192.js",
    "title": "Voynich Manuscript",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-192/",
    "filename": "p3-high-192.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-192.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-001.voynich-manuscript",
    "questionTypes": [
      "true-false-not-given",
      "matching-features",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p1-high-200": {
    "examId": "p1-high-200",
    "dataKey": "p1-high-200",
    "script": "./p1-high-200.js",
    "title": "Australia’s Airborne Dentists",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2,
    "path": "reading/P1/p1-high-200/",
    "filename": "p1-high-200.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-200.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-030.airborne-dentists",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-211": {
    "examId": "p1-high-211",
    "dataKey": "p1-high-211",
    "script": "./p1-high-211.js",
    "title": "Ahead of its time",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-211/",
    "filename": "p1-high-211.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-211.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-007.ahead-of-its-time",
    "questionTypes": [
      "true-false-not-given",
      "flow-chart",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "flow-chart": [
        "text_entry"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-216": {
    "examId": "p1-high-216",
    "dataKey": "p1-high-216",
    "script": "./p1-high-216.js",
    "title": "Australia’s cane toad problem",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-216/",
    "filename": "p1-high-216.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-216.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-005.cane-toad",
    "questionTypes": [
      "note-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-high-194": {
    "examId": "p1-high-194",
    "dataKey": "p1-high-194",
    "script": "./p1-high-194.js",
    "title": "The history of the British wool industry",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-194/",
    "filename": "p1-high-194.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-194.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-050.british-wool-industry",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-222": {
    "examId": "p2-low-222",
    "dataKey": "p2-low-222",
    "script": "./p2-low-222.js",
    "title": "Ideal Homes",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P2/p2-low-222/",
    "filename": "p2-low-222.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-low-222.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "short-answer",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "short-answer": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-low-223": {
    "examId": "p1-low-223",
    "dataKey": "p1-low-223",
    "script": "./p1-low-223.js",
    "title": "Effect and Cause",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P1/p1-low-223/",
    "filename": "p1-low-223.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-low-223.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b003.p1-051.effect-and-cause",
    "questionTypes": [
      "true-false-not-given",
      "flow-chart"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "flow-chart": [
        "text_entry"
      ]
    }
  },
  "p2-high-201": {
    "examId": "p2-high-201",
    "dataKey": "p2-high-201",
    "script": "./p2-high-201.js",
    "title": "Multi-tasking and the brain",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P2/p2-high-201/",
    "filename": "p2-high-201.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-201.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p2-031.multi-tasking-and-the-brain",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-medium-217": {
    "examId": "p2-medium-217",
    "dataKey": "p2-medium-217",
    "script": "./p2-medium-217.js",
    "title": "A mechanical friend for children",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-217/",
    "filename": "p2-medium-217.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-217.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b007.p2-055.a-mechanical-friend-for-children",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p2-medium-209": {
    "examId": "p2-medium-209",
    "dataKey": "p2-medium-209",
    "script": "./p2-medium-209.js",
    "title": "Decision Fatigue",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-209/",
    "filename": "p2-medium-209.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-209.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-049.decision-fatigue",
    "questionTypes": [
      "matching-information",
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-medium-213": {
    "examId": "p2-medium-213",
    "dataKey": "p2-medium-213",
    "script": "./p2-medium-213.js",
    "title": "Growing more for less",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-213/",
    "filename": "p2-medium-213.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-213.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-025.growing-more-for-less",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-high-204": {
    "examId": "p3-high-204",
    "dataKey": "p3-high-204",
    "script": "./p3-high-204.js",
    "title": "When people are ‘deaf’ to music",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-high-204/",
    "filename": "p3-high-204.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-204.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-016.deaf-to-music",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    }
  },
  "p3-high-206": {
    "examId": "p3-high-206",
    "dataKey": "p3-high-206",
    "script": "./p3-high-206.js",
    "title": "200 Years of Australian Landscapes at the Royal Academy in London",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-206/",
    "filename": "p3-high-206.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-206.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-002.australian-landscapes",
    "questionTypes": [
      "yes-no-not-given",
      "multiple-choice",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    }
  },
  "p3-high-212": {
    "examId": "p3-high-212",
    "dataKey": "p3-high-212",
    "script": "./p3-high-212.js",
    "title": "Children’s literature studies today",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-212/",
    "filename": "p3-high-212.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-212.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-009.childrens-literature",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    }
  },
  "p3-high-218": {
    "examId": "p3-high-218",
    "dataKey": "p3-high-218",
    "script": "./p3-high-218.js",
    "title": "The Causes of Linguistic Change",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-218/",
    "filename": "p3-high-218.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-218.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-042.causes-linguistic-change",
    "questionTypes": [
      "summary-completion",
      "true-false-not-given",
      "matching-features"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p3-low-219": {
    "examId": "p3-low-219",
    "dataKey": "p3-low-219",
    "script": "./p3-low-219.js",
    "title": "The origin of language",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-219/",
    "filename": "p3-low-219.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-219.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-020.origin-language",
    "questionTypes": [
      "multiple-choice",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice",
        "choice_set"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    }
  },
  "p3-low-999": {
    "examId": "p3-low-999",
    "dataKey": "p3-low-999",
    "script": "./p3-low-999.js",
    "title": "Risk taking",
    "category": "P3",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-999/",
    "filename": "p3-low-999.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p3-low-999.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-035.risk-taking",
    "questionTypes": [
      "matching-sentence-endings",
      "matching-information",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "matching-sentence-endings": [
        "option_mapping"
      ],
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-medium-197": {
    "examId": "p3-medium-197",
    "dataKey": "p3-medium-197",
    "script": "./p3-medium-197.js",
    "title": "Australia’s Megafauna Controversy",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-medium-197/",
    "filename": "p3-medium-197.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-197.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-040.megafauna",
    "questionTypes": [
      "yes-no-not-given",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-low-198": {
    "examId": "p3-low-198",
    "dataKey": "p3-low-198",
    "script": "./p3-low-198.js",
    "title": "Child’s Play in Medieval England",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 4,
    "path": "reading/P3/p3-low-198/",
    "filename": "p3-low-198.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-198.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.matching-variants.features-main.childs-play",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p3-low-078": {
    "examId": "p3-low-078",
    "dataKey": "p3-low-078",
    "script": "./p3-low-078.js",
    "title": "P3 (ds ) - Music Language We All Speak",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-low-078/",
    "filename": "p3-low-078.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-low-078.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-11",
    "questionTypes": [
      "short-answer",
      "true-false-not-given",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "short-answer": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-227": {
    "examId": "p1-high-227",
    "dataKey": "p1-high-227",
    "script": "./p1-high-227.js",
    "title": "The Whale Goes to Court",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P1/p1-high-227/",
    "filename": "p1-high-227.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-227.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-025.whale-goes-to-court",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-225": {
    "examId": "p2-high-225",
    "dataKey": "p2-high-225",
    "script": "./p2-high-225.js",
    "title": "The problem of graffiti",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-225/",
    "filename": "p2-high-225.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-225.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.graffiti",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "sentence-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "sentence-completion": [
        "text_entry"
      ]
    }
  },
  "p3-high-228": {
    "examId": "p3-high-228",
    "dataKey": "p3-high-228",
    "script": "./p3-high-228.js",
    "title": "On art and artists",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-228/",
    "filename": "p3-high-228.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-228.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-019.on-art-and-artists",
    "questionTypes": [
      "matching-information",
      "matching-features",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-229": {
    "examId": "p1-high-229",
    "dataKey": "p1-high-229",
    "script": "./p1-high-229.js",
    "title": "New Understanding of Giraffes in the Wild",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-229/",
    "filename": "p1-high-229.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-229.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.giraffe",
    "questionTypes": [
      "true-false-not-given",
      "table-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "table-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-230": {
    "examId": "p1-high-230",
    "dataKey": "p1-high-230",
    "script": "./p1-high-230.js",
    "title": "The History of the Pencil",
    "category": "P1",
    "frequency": "high",
    "difficultyScore": 1.5,
    "path": "reading/P1/p1-high-230/",
    "filename": "p1-high-230.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-230.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.pencil.standard",
    "questionTypes": [
      "note-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-high-231": {
    "examId": "p1-high-231",
    "dataKey": "p1-high-231",
    "script": "./p1-high-231.js",
    "title": "The History of the Pencil",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2,
    "path": "reading/P1/p1-high-231/",
    "filename": "p1-high-231.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p1-high-231.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.pencil.flow-chart",
    "questionTypes": [
      "note-completion",
      "true-false-not-given",
      "flow-chart"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ],
      "flow-chart": [
        "text_entry"
      ]
    }
  },
  "p2-high-232": {
    "examId": "p2-high-232",
    "dataKey": "p2-high-232",
    "script": "./p2-high-232.js",
    "title": "The origin and development of applause",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 4,
    "path": "reading/P2/p2-high-232/",
    "filename": "p2-high-232.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-232.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.origin-and-development-of-applause",
    "questionTypes": [
      "heading-matching",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-high-233": {
    "examId": "p2-high-233",
    "dataKey": "p2-high-233",
    "script": "./p2-high-233.js",
    "title": "Why don’t we sleep",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P2/p2-high-233/",
    "filename": "p2-high-233.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-233.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b009.p2-073.why-don-t-we-sleep",
    "questionTypes": [
      "summary-completion",
      "matching-information",
      "matching-features"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "text_entry"
      ],
      "matching-information": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p2-high-234": {
    "examId": "p2-high-234",
    "dataKey": "p2-high-234",
    "script": "./p2-high-234.js",
    "title": "How do plants talk to each other",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 4,
    "path": "reading/P2/p2-high-234/",
    "filename": "p2-high-234.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-234.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-020.plants-talk",
    "questionTypes": [
      "heading-matching",
      "summary-completion",
      "matching-features"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ]
    }
  },
  "p3-high-221": {
    "examId": "p3-high-221",
    "dataKey": "p3-high-221",
    "script": "./p3-high-221.js",
    "title": "The Animal Connection",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 4,
    "path": "reading/P3/p3-high-221/",
    "filename": "p3-high-221.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p3-high-221.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-055.animal-connection",
    "questionTypes": [
      "yes-no-not-given",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p2-high-235": {
    "examId": "p2-high-235",
    "dataKey": "p2-high-235",
    "script": "./p2-high-235.js",
    "title": "The return of the black-footed ferret",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3,
    "path": "reading/P2/p2-high-235/",
    "filename": "p2-high-235.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p2-high-235.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-013.ferret",
    "questionTypes": [
      "sentence-completion",
      "matching-features",
      "matching-information"
    ],
    "questionTypeDetails": {
      "sentence-completion": [
        "text_entry"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "matching-information": [
        "option_mapping"
      ]
    }
  },
  "p2-high-236": {
    "examId": "p2-high-236",
    "dataKey": "p2-high-236",
    "script": "./p2-high-236.js",
    "title": "War of the Plants",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 4,
    "path": "reading/P2/p2-high-236/",
    "filename": "p2-high-236.html",
    "hasHtml": true,
    "hasPdf": true,
    "pdfFilename": "ReadingPractice/PDF/p2-high-236.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-044.war-of-the-plants",
    "questionTypes": [
      "matching-information",
      "true-false-not-given",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "true-false-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-high-229": {
    "examId": "p3-high-229",
    "dataKey": "p3-high-229",
    "script": "./p3-high-229.js",
    "title": "All in the family",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 4,
    "path": "reading/P3/p3-high-229/",
    "filename": "p3-high-229.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p3-high-229.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-004.all-in-family",
    "questionTypes": [
      "yes-no-not-given",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p2-high-239": {
    "examId": "p2-high-239",
    "dataKey": "p2-high-239",
    "script": "./p2-high-239.js",
    "title": "Nanotechnology: the science of the very small",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-239/",
    "filename": "p2-high-239.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p2-high-239.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-038.nanotechnology",
    "questionTypes": [
      "summary-completion",
      "matching-information",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "text_entry"
      ],
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ]
    }
  },
  "p2-low-240": {
    "examId": "p2-low-240",
    "dataKey": "p2-low-240",
    "script": "./p2-low-240.js",
    "title": "Coins - the first form of money",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-240/",
    "filename": "p2-low-240.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p2-low-240.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-045.coins-first-money",
    "questionTypes": [
      "heading-matching",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-240": {
    "examId": "p1-high-240",
    "dataKey": "p1-high-240",
    "script": "./p1-high-240.js",
    "title": "The Origins of Weather Forecasting",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-240/",
    "filename": "p1-high-240.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p1-high-240.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b002.p1-026.weather-forecasting",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-242": {
    "examId": "p2-low-242",
    "dataKey": "p2-low-242",
    "script": "./p2-low-242.js",
    "title": "Walking and shoes in eighteenth-century London",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-low-242/",
    "filename": "p2-low-242.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p2-low-242.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b004.p2-001.walking-and-shoes",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-low-240": {
    "examId": "p3-low-240",
    "dataKey": "p3-low-240",
    "script": "./p3-low-240.js",
    "title": "How a prehistoric predator took to the skies",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": null,
    "path": "reading/P3/p3-low-240/",
    "filename": "p3-low-240.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p3-low-240.pdf",
    "sourceKind": "generated-reading",
    "questionTypes": [
      "summary-completion",
      "yes-no-not-given",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-medium-241": {
    "examId": "p3-medium-241",
    "dataKey": "p3-medium-241",
    "script": "./p3-medium-241.js",
    "title": "Who looks after the children in today's Britain?",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-medium-241/",
    "filename": "p3-medium-241.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-241.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-036.who-looks-after-children",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-medium-243": {
    "examId": "p2-medium-243",
    "dataKey": "p2-medium-243",
    "script": "./p2-medium-243.js",
    "title": "The internal body clock",
    "category": "P2",
    "frequency": "medium",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-243/",
    "filename": "p2-medium-243.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p2-medium-243.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b005.p2-054.internal-body-clock",
    "questionTypes": [
      "matching-information",
      "summary-completion",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "choice_set"
      ]
    }
  },
  "p3-medium-244": {
    "examId": "p3-medium-244",
    "dataKey": "p3-medium-244",
    "script": "./p3-medium-244.js",
    "title": "Look who was talking",
    "category": "P3",
    "frequency": "low",
    "difficultyScore": 4,
    "path": "reading/P3/p3-medium-244/",
    "filename": "p3-medium-244.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "ReadingPractice/PDF/p3-medium-244.pdf",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b006.p3-053.look-who-was-talking",
    "questionTypes": [
      "matching-features",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "matching-features": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-medium-245": {
    "examId": "p2-medium-245",
    "dataKey": "p2-medium-245",
    "script": "./p2-medium-245.js",
    "title": "Understanding climate change",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-245/",
    "filename": "p2-medium-245.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.climate",
    "questionTypes": [
      "summary-completion",
      "table-completion",
      "multiple-choice",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "summary-completion": [
        "text_entry"
      ],
      "table-completion": [
        "text_entry"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-medium-246": {
    "examId": "p1-medium-246",
    "dataKey": "p1-medium-246",
    "script": "./p1-medium-246.js",
    "title": "Socotra Island",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-medium-246/",
    "filename": "p1-medium-246.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.socotra-island",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p1-medium-247": {
    "examId": "p1-medium-247",
    "dataKey": "p1-medium-247",
    "script": "./p1-medium-247.js",
    "title": "Building a castle",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 3,
    "path": "reading/P1/p1-medium-247/",
    "filename": "p1-medium-247.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.castle",
    "questionTypes": [
      "true-false-not-given",
      "multiple-choice",
      "flow-chart"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "flow-chart": [
        "text_entry"
      ]
    }
  },
  "p2-medium-248": {
    "examId": "p2-medium-248",
    "dataKey": "p2-medium-248",
    "script": "./p2-medium-248.js",
    "title": "Introduction to a book about the assessment of carbon footprints",
    "category": "P2",
    "frequency": "high",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-medium-248/",
    "filename": "p2-medium-248.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "frequencyMonth": "2026-12",
    "zyzPassageId": "passage.b011.new-014.introduction-to-a-book-about-the-assessment-of-carbon-footprints",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p3-medium-248": {
    "examId": "p3-medium-248",
    "dataKey": "p3-medium-248",
    "script": "./p3-medium-248.js",
    "title": "Marketing and Mind Control",
    "category": "P3",
    "frequency": "medium",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-medium-248/",
    "filename": "p3-medium-248.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "zyzPassageId": "passage.b009.p3-073.marketing-and-mind-control",
    "frequencyMonth": "2026-12",
    "questionTypes": [
      "multiple-choice",
      "yes-no-not-given",
      "matching-sentence-endings"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "yes-no-not-given": [
        "single_choice"
      ],
      "matching-sentence-endings": [
        "option_mapping"
      ]
    }
  },
  "p1-medium-249": {
    "examId": "p1-medium-249",
    "dataKey": "p1-medium-249",
    "script": "./p1-medium-249.js",
    "title": "Mystery Drawing",
    "category": "P1",
    "frequency": "medium",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-medium-249/",
    "filename": "p1-medium-249.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "zyzPassageId": "passage.b009.p1-070.mystery-drawing",
    "frequencyMonth": "2026-12",
    "questionTypes": [
      "note-completion",
      "true-false-not-given"
    ],
    "questionTypeDetails": {
      "note-completion": [
        "text_entry"
      ],
      "true-false-not-given": [
        "single_choice"
      ]
    }
  },
  "p2-high-250": {
    "examId": "p2-high-250",
    "dataKey": "p2-high-250",
    "script": "./p2-high-250.js",
    "title": "Seeing in the Sea",
    "category": "P2",
    "frequency": "low",
    "difficultyScore": 3.5,
    "path": "reading/P2/p2-high-250/",
    "filename": "p2-high-250.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "zyzPassageId": "passage.b007.p2-060.seeing-in-the-sea",
    "frequencyMonth": "2026-12",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-medium-251": {
    "examId": "p1-medium-251",
    "dataKey": "p1-medium-251",
    "script": "./p1-medium-251.js",
    "title": "Learning by example",
    "category": "P1",
    "frequency": "low",
    "difficultyScore": 3,
    "path": "reading/P1/p1-medium-251/",
    "filename": "p1-medium-251.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "zyzPassageId": "passage.b009.p1-069.learning-by-example-evidence-from-studies-of-rats-and-birds",
    "frequencyMonth": "2026-12",
    "questionTypes": [
      "matching-information",
      "true-false-not-given",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "true-false-not-given": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ]
    }
  },
  "p2-low-252": {
    "examId": "p2-low-252",
    "dataKey": "p2-low-252",
    "script": "./p2-low-252.js",
    "title": "Goya's portraits Goya",
    "category": "P2",
    "frequency": "low",
    "frequencyMonth": "2026-12",
    "difficultyScore": 4,
    "path": "reading/P2/p2-low-252/",
    "filename": "p2-low-252.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "zyzPassageId": "passage.owner.20261005.overnight.n046",
    "questionTypes": [
      "matching-information",
      "multiple-choice",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-information": [
        "option_mapping"
      ],
      "multiple-choice": [
        "choice_set"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p2-low-253": {
    "examId": "p2-low-253",
    "dataKey": "p2-low-253",
    "script": "./p2-low-253.js",
    "title": "IQ Scores",
    "category": "P2",
    "frequency": "low",
    "frequencyMonth": "2026-12",
    "difficultyScore": 4,
    "path": "reading/P2/p2-low-253/",
    "filename": "p2-low-253.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "zyzPassageId": "passage.owner.20261005.overnight.n094-n122",
    "questionTypes": [
      "matching-features",
      "matching-information",
      "summary-completion"
    ],
    "questionTypeDetails": {
      "matching-features": [
        "option_mapping"
      ],
      "matching-information": [
        "option_mapping"
      ],
      "summary-completion": [
        "text_entry"
      ]
    }
  },
  "p1-high-254": {
    "examId": "p1-high-254",
    "dataKey": "p1-high-254",
    "script": "./p1-high-254.js",
    "title": "Traditional Maori Fish Hooks",
    "category": "P1",
    "frequency": "high",
    "frequencyMonth": "2026-12",
    "difficultyScore": 3,
    "path": "reading/P1/p1-high-254/",
    "filename": "p1-high-254.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "zyzPassageId": "passage.owner.20261005.overnight.n063",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  },
  "p3-high-255": {
    "examId": "p3-high-255",
    "dataKey": "p3-high-255",
    "script": "./p3-high-255.js",
    "title": "Songs of Ourselves",
    "category": "P3",
    "frequency": "high",
    "frequencyMonth": "2026-12",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-255/",
    "filename": "p3-high-255.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "zyzPassageId": "passage.owner.20261004.intake2.f14",
    "questionTypes": [
      "heading-matching",
      "matching-features",
      "multiple-choice"
    ],
    "questionTypeDetails": {
      "heading-matching": [
        "option_mapping"
      ],
      "matching-features": [
        "option_mapping"
      ],
      "multiple-choice": [
        "single_choice"
      ]
    }
  },
  "p3-high-256": {
    "examId": "p3-high-256",
    "dataKey": "p3-high-256",
    "script": "./p3-high-256.js",
    "title": "The controversy about the origins of money – did it really originate from bartering?",
    "category": "P3",
    "frequency": "high",
    "frequencyMonth": "2026-12",
    "difficultyScore": 4.5,
    "path": "reading/P3/p3-high-256/",
    "filename": "p3-high-256.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "zyzPassageId": "passage.owner.20261004.intake2.f16",
    "questionTypes": [
      "multiple-choice",
      "summary-completion",
      "yes-no-not-given"
    ],
    "questionTypeDetails": {
      "multiple-choice": [
        "single_choice"
      ],
      "summary-completion": [
        "option_mapping"
      ],
      "yes-no-not-given": [
        "single_choice"
      ]
    }
  },
  "p1-high-257": {
    "examId": "p1-high-257",
    "dataKey": "p1-high-257",
    "script": "./p1-high-257.js",
    "title": "The Sunlight Soap Story",
    "category": "P1",
    "frequency": "high",
    "frequencyMonth": "2026-12",
    "difficultyScore": 2.5,
    "path": "reading/P1/p1-high-257/",
    "filename": "p1-high-257.html",
    "hasHtml": true,
    "hasPdf": false,
    "pdfFilename": "",
    "sourceKind": "generated-reading",
    "zyzPassageId": "passage.owner.20261005.adjudication.n062",
    "questionTypes": [
      "true-false-not-given",
      "note-completion"
    ],
    "questionTypeDetails": {
      "true-false-not-given": [
        "single_choice"
      ],
      "note-completion": [
        "text_entry"
      ]
    }
  }
};

  // Released duplicates of one passage. A retired ID keeps resolving to the
  // entry that superseded it, but only canonical entries are listed.
  const RETIRED_EXAM_IDS = {
    "p2-high-192": "p2-low-104",
    "p2-low-051": "p2-low-140",
    "p2-medium-058": "p2-low-147"
  };
  Object.keys(RETIRED_EXAM_IDS).forEach(function aliasRetiredExam(id) {
    Object.defineProperty(manifest, id, { value: manifest[RETIRED_EXAM_IDS[id]], enumerable: false });
  });

  function resolveReadingExamId(id) {
    const key = id == null ? '' : String(id);
    return Object.prototype.hasOwnProperty.call(RETIRED_EXAM_IDS, key) ? RETIRED_EXAM_IDS[key] : key;
  }

  function clonePathRoot() {
    return Object.assign({}, PATH_ROOT);
  }

  function cloneIndexEntry(entry) {
    return Object.assign({}, entry, cloneQuestionTypeMetadata(entry));
  }

  function cloneQuestionTypeMetadata(entry) {
    return {
      questionTypes: Array.isArray(entry.questionTypes) ? entry.questionTypes.slice() : [],
      questionTypeDetails: Object.fromEntries(Object.entries(entry.questionTypeDetails || {}).map(function ([type, variants]) { return [type, variants.slice()]; }))
    };
  }

  function buildReadingExamIndex() {
    const index = Object.keys(manifest).map(function mapEntry(id) {
      const entry = manifest[id] || {};
      return {
        id: entry.examId || id,
        title: entry.title || '',
        category: entry.category || '',
        frequency: entry.frequency || '',
        ...cloneQuestionTypeMetadata(entry),
        difficultyScore: entry.difficultyScore,
        path: entry.path || '',
        filename: entry.filename || '',
        hasHtml: entry.hasHtml === true,
        hasPdf: entry.hasPdf === true,
        pdfFilename: entry.pdfFilename || '',
        sourceKind: entry.sourceKind || (entry.script ? 'generated-reading' : 'pdf-only'),
        type: 'reading'
      };
    });
    index.pathRoot = clonePathRoot();
    return index;
  }

  function getReadingExamIndex() {
    const index = global.__READING_EXAM_INDEX__;
    const cloned = Array.isArray(index) ? index.map(cloneIndexEntry) : buildReadingExamIndex();
    cloned.pathRoot = clonePathRoot();
    return cloned;
  }

  global.__READING_EXAM_MANIFEST__ = manifest;
  global.__READING_EXAM_ALIASES__ = Object.freeze(Object.assign({}, RETIRED_EXAM_IDS));
  global.resolveReadingExamId = resolveReadingExamId;
  global.__READING_EXAM_INDEX__ = buildReadingExamIndex();
  global.__READING_EXAM_INDEX__.pathRoot = clonePathRoot();
  global.__READING_EXAM_PATH_ROOT__ = clonePathRoot();
  global.getReadingExamIndex = getReadingExamIndex;
  global.getReadingExamIndex.pathRoot = clonePathRoot();
  global.completeExamIndex = getReadingExamIndex();
})(typeof window !== "undefined" ? window : globalThis);
