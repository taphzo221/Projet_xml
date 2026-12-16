<?xml version="1.0" encoding="UTF-8"?>
<!-- Classement national : elections.xml -> tableau HTML -->
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8"/>
  <xsl:decimal-format name="fr" grouping-separator=" " decimal-separator=","/>
  <xsl:variable name="exprimes" select="//national/statistiques/@votants - //national/statistiques/@nuls"/>

  <xsl:template match="/">
    <table class="xt">
      <thead><tr><th>Rang</th><th>Candidat</th><th>Parti</th><th>Voix</th><th>%</th></tr></thead>
      <tbody>
        <xsl:for-each select="//national/resultats/resultat">
          <xsl:sort select="@voix" data-type="number" order="descending"/>
          <xsl:variable name="c" select="//candidat[@id = current()/@candidat]"/>
          <tr>
            <td><xsl:value-of select="position()"/></td>
            <td><xsl:value-of select="$c/prenom"/><xsl:text> </xsl:text><xsl:value-of select="$c/nom"/></td>
            <td><xsl:value-of select="$c/parti/@sigle"/></td>
            <td><xsl:value-of select="format-number(@voix, '# ##0', 'fr')"/></td>
            <td><xsl:value-of select="format-number(100 * @voix div $exprimes, '0,00', 'fr')"/> %</td>
          </tr>
        </xsl:for-each>
      </tbody>
    </table>
  </xsl:template>
</xsl:stylesheet>
