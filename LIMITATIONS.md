# Interpretation limits

- The catalog, sellers and terms are fictional. No marketplace integration, personal bank lookup, payment or reservation occurs.
- The preference scale is synthetic. All products have mock ratings. Ranking uses requested scores even for categories where the feature may have limited meaning.
- Rules support a bounded English vocabulary. Numeric capacity means at least that much. A weekday uses Monday as the fixed origin. Unsupported details can be missed. A request without a category asks for one. Context controls take precedence.
- Unknown card status models HDFC versus no eligible card. Other banks require explicit input. Unspecified membership and trade-in use conservative defaults.
- Task families overlap. Paraphrases share context and candidates. Query-level bootstrap intervals may understate uncertainty. Results describe one seed and one rule set. The evaluator shares the business specification with policy B. Query labels are synthetic, without human adjudication. The split was inspected during implementation.
- A failed live workflow counts as an incorrect task. Token and dollar estimates depend on provider reporting. HTTP limits apply per process. Free hosting can introduce cold starts. A production study needs independent annotations, fresh inventory, explicit privacy controls, protected inference quotas and latency monitoring.
