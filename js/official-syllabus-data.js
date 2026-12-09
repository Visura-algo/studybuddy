/* StudyBuddy OFFICIAL syllabus structures — extracted from the verified NIE
   syllabus PDFs preserved in assets/syllabus/ (Combined Mathematics, Physics,
   ICT — G.C.E. A/L, effective/implemented 2017, English medium).
   Unit/topic names come from those documents' contents, term-wise breakdown
   and competency headings. Subtopics are included where the competency-level
   titles were extracted verbatim; topics without subtopics are still fully
   trackable. NOTHING here is invented, and no other subject claims an
   official structure until its NIE/DoE document is recorded the same way. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.SB_OfficialSyllabus = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const t = (id, title, subs) => ({ id, title, subtopics: (subs || []).map((s, i) => ({ id: id + '-s' + (i + 1), title: s })) });
  return {
    source: 'National Institute of Education (NIE), Sri Lanka — official G.C.E. (A/L) syllabus PDFs (2017), preserved in assets/syllabus/',
    version: 'Effective/implemented from 2017 (English medium)',
    subjects: {
      'combined-mathematics': {
        name: 'Combined Mathematics',
        units: [
          { id: 'cm1', title: 'Combined Mathematics I', topics: [
            t('cm-real-numbers', 'Real numbers', ['Classifies the set of real numbers (1.1)', 'Surds and decimal representations (1.2)']),
            t('cm-functions', 'Functions', ['Review of functions (2.1)', 'Types of functions (2.2)']),
            t('cm-quadratic', 'Quadratic functions and quadratic equations', ['Properties of quadratic functions (3.1)', 'Roots of a quadratic equation (3.2)']),
            t('cm-polynomials', 'Polynomials', ['Explores polynomials of a single variable (4.1)', 'Algebraic operations (4.2)', 'Remainder and factor theorems (4.3)']),
            t('cm-rational', 'Rational functions', ['Partial fractions (5.1)']),
            t('cm-index-log', 'Index laws and logarithmic laws', ['Index and logarithmic laws (6.1)']),
            t('cm-inequalities', 'Inequalities', ['Basic properties of inequalities (7.1)', 'Analyses inequalities (7.2)', 'Modulus inequalities (7.3)']),
            t('cm-angular', 'Angular measurements', ['Radians and degrees (8.1)', 'Arc length and sector area (8.2)']),
            t('cm-circular', 'Circular functions', ['Basic trigonometric functions (9.1)', 'Values at standard angles (9.2)', 'Angles differing by multiples of π/2 and π (9.3)', 'Graphical behaviour of circular functions (9.4)', 'General solutions of trigonometric equations (9.5)']),
            t('cm-trig-identities', 'Trigonometric identities', ['Pythagorean identities (10.1)', 'Sum and difference formulae (10.2)', 'Product-sum and sum-product formulae (10.3)', 'Double, triple and half angle formulae (10.4)']),
            t('cm-sine-cosine-rule', 'Sine rule and cosine rule', ['States sine rule and cosine rule (11.1)', 'Proves and applies the rules (11.2)']),
            t('cm-inverse-trig', 'Inverse trigonometric functions', ['Inverse trigonometric functions (12.1)', 'Graphical representation (12.2)', 'Solving problems (12.3)']),
            t('cm-limits', 'Limits', ['Meaning of a limit (13.1)', 'Limit theorems (13.2)', 'Standard limit (xⁿ−aⁿ)/(x−a) (13.3)', 'Limit sin x/x (13.4)', 'One-sided limits (13.5)', 'Limits at infinity (13.6)', 'Infinite limits (13.7)', 'Continuity at a point (13.8)']),
            t('cm-derivatives', 'Derivatives'),
            t('cm-derivative-apps', 'Applications of derivatives'),
            t('cm-integration', 'Integration'),
            t('cm-straight-line', 'Straight line'),
            t('cm-circle', 'Circle'),
            t('cm-perm-comb', 'Permutations and combinations'),
            t('cm-induction', 'Principle of mathematical induction'),
            t('cm-series', 'Series'),
            t('cm-binomial', 'Binomial expansion'),
            t('cm-complex', 'Complex numbers'),
            t('cm-matrices', 'Matrices')
          ] },
          { id: 'cm2', title: 'Combined Mathematics II', topics: [
            t('cm2-vectors', 'Vectors'),
            t('cm2-forces-point', 'Systems of coplanar forces acting at a point'),
            t('cm2-forces-rigid', 'Systems of coplanar forces acting on a rigid body'),
            t('cm2-motion-line', 'Motion in a straight line'),
            t('cm2-projectiles', 'Projectiles'),
            t('cm2-friction', 'Friction'),
            t('cm2-relative-motion', 'Relative motion'),
            t('cm2-newton', "Newton's laws of motion"),
            t('cm2-work-energy', 'Work, power and energy'),
            t('cm2-impulse', 'Impulse and collision'),
            t('cm2-circular-motion', 'Circular motion'),
            t('cm2-jointed-frames', 'Jointed rods and frameworks'),
            t('cm2-shm', 'Simple harmonic motion'),
            t('cm2-centre-mass', 'Centre of mass'),
            t('cm2-probability', 'Probability'),
            t('cm2-statistics', 'Statistics')
          ] }
        ]
      },
      'physics': {
        name: 'Physics',
        units: [
          { id: 'ph1', title: 'Unit 1: Measurement', topics: [
            t('ph-scope', 'Scope of physics and scientific method (1.1)'),
            t('ph-units-dimensions', 'Physical quantities, units and dimensions', ['Uses units appropriately (1.2)', 'Investigates quantities using dimensions (1.3)']),
            t('ph-measuring', 'Measuring instruments and errors (1.4)'),
            t('ph-vectors', 'Scalars and vectors (1.5)')
          ] },
          { id: 'ph2', title: 'Unit 2: Mechanics', topics: [
            t('ph-kinematics', 'Kinematics and projectile motion (2.1)'),
            t('ph-resultant', 'Resultant forces, moments and centre of gravity (2.2)'),
            t('ph-newton', "Newton's laws, momentum and friction (2.3)"),
            t('ph-equilibrium', 'Equilibrium (2.4)'),
            t('ph-work-energy', 'Work, energy and power (2.5)')
          ] },
          { id: 'ph3', title: 'Unit 3: Oscillations and Waves', topics: [t('ph-osc-waves', 'Oscillations and waves')] },
          { id: 'ph4', title: 'Unit 4: Thermal Physics', topics: [t('ph-thermal', 'Thermal physics')] },
          { id: 'ph5', title: 'Unit 5: Gravitational Field', topics: [t('ph-gravity', 'Gravitational field')] },
          { id: 'ph6', title: 'Unit 6: Electrostatic Field', topics: [t('ph-electrostatic', 'Electrostatic field')] },
          { id: 'ph7', title: 'Unit 7: Magnetic Field', topics: [t('ph-magnetic', 'Magnetic field')] },
          { id: 'ph8', title: 'Unit 8: Current Electricity', topics: [t('ph-current', 'Current electricity')] },
          { id: 'ph9', title: 'Unit 9: Electronics', topics: [t('ph-electronics', 'Electronics')] },
          { id: 'ph10', title: 'Unit 10: Mechanical Properties of Matter', topics: [t('ph-mech-props', 'Mechanical properties of matter')] },
          { id: 'ph11', title: 'Unit 11: Matter and Radiation', topics: [t('ph-matter-radiation', 'Matter and radiation')] }
        ]
      },
      'ict-al': {
        name: 'Information and Communication Technology',
        units: [
          { id: 'ict1', title: 'Unit 1: Concept of ICT', topics: [
            t('ict1-building-blocks', 'Basic building blocks of information (1.1)'),
            t('ict1-need-of-tech', 'Need of technology to create and manage information (1.2)'),
            t('ict1-abstract-model', 'Abstract model of information creation (1.3)'),
            t('ict1-components', 'Basic components of a computer system (1.4)'),
            t('ict1-data-processing', 'Activities of data processing (1.5)'),
            t('ict1-domains', 'Applications of ICT in different domains (1.6)'),
            t('ict1-impact', 'Impact of ICT on society (1.7)')
          ] },
          { id: 'ict2', title: 'Unit 2: Introduction to Computer', topics: [
            t('ict2-evolution', 'Evolution of computing devices and generations (2.1)'),
            t('ict2-hardware', 'Computer hardware and interfaces (2.2)')
          ] },
          { id: 'ict3', title: 'Unit 3: Data Representation', topics: [t('ict-data-rep', 'Data representation')] },
          { id: 'ict4', title: 'Unit 4: Fundamentals of Digital Circuits', topics: [t('ict-digital', 'Fundamentals of digital circuits')] },
          { id: 'ict5', title: 'Unit 5: Computer Operating System', topics: [t('ict-os', 'Computer operating system')] },
          { id: 'ict6', title: 'Unit 6: Data Communication and Networking', topics: [t('ict-networking', 'Data communication and networking')] },
          { id: 'ict7', title: 'Unit 7: System Analysis and Design', topics: [t('ict-sad', 'System analysis and design')] },
          { id: 'ict8', title: 'Unit 8: Database Management', topics: [t('ict-database', 'Database management')] },
          { id: 'ict9', title: 'Unit 9: Programming', topics: [t('ict-programming', 'Programming')] },
          { id: 'ict10', title: 'Unit 10: Web Development', topics: [t('ict-web', 'Web development')] },
          { id: 'ict11', title: 'Unit 11: Internet of Things', topics: [t('ict-iot', 'Internet of Things')] },
          { id: 'ict12', title: 'Unit 12: ICT in Business', topics: [t('ict-business', 'ICT in business')] },
          { id: 'ict13', title: 'Unit 13: New Trends and Future Directions of ICT', topics: [t('ict-trends', 'New trends and future directions of ICT'), t('ict-project', 'Project')] }
        ]
      }
    }
  };
});
