<?xml version="1.0" encoding="UTF-8"?>
<!-- Résultats d'une région (paramètre "region") : elections.xml -> HTML -->
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8"/>
  <xsl:decimal-format name="fr" grouping-separator=" " decimal-separator=","/>
  <xsl:param name="region" select="'r-thies'"/>
  <xsl:variable name="r" select="//region[@id = $region]"/>
  <xsl:variable name="inscrits" select="sum($r//statistiques/@inscrits)"/>
  <xsl:variable name="votants"  select="sum($r//statistiques/@votants)"/>
  <xsl:variable name="exprimes" select="$votants - sum($r//statistiques/@nuls)"/>

  <xsl:template match="/">
    <h3><xsl:value-of select="$r/nom"/></h3>
    <p>
      <xsl:value-of select="format-number($inscrits, '# ##0', 'fr')"/> inscrits ·
      participation <xsl:value-of select="format-number(100 * $votants div $inscrits, '0,00', 'fr')"/> % ·
      <xsl:value-of select="count($r/departements/departement)"/> départements
    </p>
    <table class="xt">
      <thead><tr><th>Candidat</th><th>Voix</th><th>%</th></tr></thead>
      <tbody>
        <xsl:for-each select="//candidat">
          <xsl:sort select="sum($r//resultat[@candidat = current()/@id]/@voix)" data-type="number" order="descending"/>
          <xsl:if test="position() &lt;= 5">
            <xsl:variable name="v" select="sum($r//resultat[@candidat = current()/@id]/@voix)"/>
            <tr>
              <td><xsl:value-of select="prenom"/><xsl:text> </xsl:text><xsl:value-of select="nom"/></td>
              <td><xsl:value-of select="format-number($v, '# ##0', 'fr')"/></td>
              <td><xsl:value-of select="format-number(100 * $v div $exprimes, '0,00', 'fr')"/> %</td>
            </tr>
          </xsl:if>
        </xsl:for-each>
      </tbody>
    </table>
  </xsl:template>
</xsl:stylesheet>
