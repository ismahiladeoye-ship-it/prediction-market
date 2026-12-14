import Navbar from '../components/Navbar';
import ProductGallery from '../components/ProductGallery';
import Footer from '../components/Footer';
import useCategoryCounts from '../hooks/useCategoryCounts';
import { departmentLink, findDepartment, findShopSection, sectionTypes, shopSectionLink } from '../utils/taxonomy';

// A Men's or Women's menu section, e.g. /women/joggers: every product from the
// section's categories (Women's Joggers also shows Activewear joggers), with a
// Type filter when it holds more than one kind of product.
const ShopSection = ({ department, slug }) => {
  const dept = findDepartment(department);
  const section = findShopSection(department, slug);
  const counts = useCategoryCounts();
  const types = section ? sectionTypes(counts, department, section) : [];
  const title = section ? `${dept.title}'s ${section.title}` : 'Page not found';
  const link = shopSectionLink(department, slug);

  return (
    <div>
      <Navbar />
      <main>
        <ProductGallery
          key={link}
          department={department}
          section={section?.slug}
          types={types}
          title={title}
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: dept.title, to: departmentLink(department) },
            { label: section?.title || 'Page not found', to: link },
          ]}
          notFound={!section}
          notFoundText='This page does not exist'
        />
      </main>
      <Footer />
    </div>
  );
};

export default ShopSection;
